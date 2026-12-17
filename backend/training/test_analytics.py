from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Session, SessionWorkout


class ChartAggregationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('chart-owner')
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def session(self, **kwargs):
        return Session.objects.create(
            **dict(
                user=self.user,
                name='Training',
                category='Strength',
                minutes=45,
                date='2026-12-10',
                status='completed',
                **kwargs,
            )
        )

    def query(self, **kwargs):
        response = self.client.post(
            '/api/analytics/',
            dict(metric='time', group='activity', start='2026-12-01', end='2026-12-31', **kwargs),
            format='json',
        )
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def test_scope_and_medium_filter_completed_activities_without_expanding_climbs(self):
        board = dict(
            kind='climbing',
            climbing_type='bouldering',
            climbing_location='board',
            climbing_scope='4x4',
            scope_name='4x4',
            actual_minutes=55,
        )
        self.session(
            **board,
            board_type='kilter',
            climbs=[{'grade': 'V4'}] * 12,
            timer={'started_at': 1, 'elapsed_ms': 1800000},
        )
        self.session(**board, board_type='moon')
        self.session(
            kind='climbing',
            climbing_type='bouldering',
            climbing_location='indoor',
            actual_minutes=12,
        )
        self.session(
            kind='climbing',
            climbing_type='sport',
            climbing_location='outdoor',
            actual_minutes=20,
            climbing_scope='custom:7',
            scope_name='Links',
        )
        self.session(actual_minutes=15)
        self.assertEqual(
            self.query(medium='board', board='kilter', scope='4x4')['data'],
            [dict(label='Bouldering', value=30, count=1)],
        )
        self.assertEqual(self.query(discipline='bouldering')['allocated_minutes'], 97)
        self.assertEqual(self.query(scope='open')['allocated_minutes'], 12)
        self.assertEqual(self.query(scope='custom:7', discipline='rope')['allocated_minutes'], 20)
        self.assertEqual(self.query(scope='4x4', medium='outdoor')['data'], [])
        self.assertEqual(self.chart('time', 'scope')['allocated_minutes'], 117)
        counts = self.chart('count', 'scope')
        self.assertEqual(
            {r['label']: r['value'] for r in counts['data']},
            {'4x4': 2, 'Open climbing': 1, 'Links': 1},
        )
        self.assertEqual(counts['unit'], 'activities')
        self.assertEqual(self.chart('sessions', 'day')['data'][0]['value'], 5)
        for filters in [
            dict(board='invalid'),
            dict(board='moon', medium='indoor'),
            dict(medium='board', discipline='rope'),
        ]:
            payload = dict(metric='count', group='scope', end='2026-12-31', **filters)
            self.assertEqual(
                self.client.post('/api/analytics/', payload, format='json').status_code, 400
            )

    def test_oversized_warmup_never_inflates_chart_after_timer_correction(self):
        timer = dict(
            started_at=1000,
            elapsed_ms=1800000,
            stopped_at=1801000,
            running_since=None,
            exercise_ms={'warm': 1536 * 60000, 'other': 600000},
        )
        session = self.session(
            timer=timer,
            actual_minutes=30,
            effort=6,
            exercises=[
                dict(id='warm', name='Finger Warm Up', target='Easy'),
                dict(id='other', name='Pulls', target='3 sets'),
            ],
            results=[dict(done=True, actual=''), dict(done=True, actual='')],
        )
        self.assertEqual(
            {r['label']: r['value'] for r in self.query()['data']},
            {'Unclassified': 10, 'Unallocated time': 20},
        )
        url = f'/api/sessions/{session.id}/'
        self.assertEqual(self.client.patch(url, {'timer': timer}, format='json').status_code, 400)
        timer['exercise_ms']['warm'] = 300000
        saved = self.client.patch(url, {'timer': timer}, format='json')
        self.assertEqual(saved.status_code, 200, saved.data)
        self.assertEqual(self.query()['allocated_minutes'], 15)

    def test_legacy_minutes_are_visible_without_inventing_exercise_times(self):
        self.session(actual_minutes=45)
        result = self.query()
        self.assertEqual(result['data'], [{'label': 'Unallocated time', 'value': 45, 'count': 1}])
        self.assertEqual(result['allocated_minutes'], 0)

    def test_activity_allocation_dropped_workouts_and_orphaned_entries(self):
        session = self.session(
            timer={
                'started_at': 1000,
                'elapsed_ms': 300000,
                'exercise_ms': {'pt': 60000, 'strength': 120000, 'deleted': 30000},
            }
        )
        SessionWorkout.objects.create(
            session=session,
            name='Mixed',
            category='Strength',
            dropped=True,
            exercises=[
                {'id': 'pt', 'name': 'Same', 'activity': 'physical_therapy'},
                {'id': 'strength', 'name': 'Same', 'activity': 'strength'},
            ],
        )
        result = self.query()
        self.assertEqual(
            {r['label']: r['value'] for r in result['data']},
            {'Physical Therapy': 1, 'Strength': 2, 'Unallocated time': 2},
        )
        self.assertEqual(result['allocated_minutes'] + result['unallocated_minutes'], 5)
        session.timer['elapsed_ms'] = 0
        session.save()
        self.assertEqual(self.query()['unallocated_minutes'], 0.5)

    def test_dates_status_and_ownership(self):
        self.session(actual_minutes=10)
        for changes in [
            {'date': '2026-11-30'},
            {'date': '2027-01-01'},
            {'status': 'planned'},
            {'user': User.objects.create_user('other')},
        ]:
            s = self.session(actual_minutes=100)
            for key, value in changes.items():
                setattr(s, key, value)
            s.save()
        result = self.query()
        self.assertEqual(result['session_count'], 1)
        self.assertEqual(result['unallocated_minutes'], 10)

    def test_average_rpe_ignores_missing_and_includes_zero(self):
        for effort in [None, 0, 8]:
            self.session(effort=effort)
        response = self.client.post(
            '/api/analytics/',
            {'metric': 'rpe', 'group': 'week', 'end': '2026-12-31'},
            format='json',
        )
        self.assertEqual(response.data['data'], [{'label': '2026-12-07', 'value': 4, 'count': 2}])
        response = self.client.post(
            '/api/analytics/',
            {'metric': 'sessions', 'group': 'month', 'end': '2026-12-31'},
            format='json',
        )
        self.assertEqual(response.data['data'][0]['value'], 3)

    def test_validation_and_authentication(self):
        for query in [
            {'metric': 'rpe', 'group': 'activity', 'end': '2026-12-31'},
            {'metric': 'time', 'group': 'day', 'start': '2027-01-01', 'end': '2026-12-31'},
        ]:
            self.assertEqual(
                self.client.post('/api/analytics/', query, format='json').status_code, 400
            )
        self.client.force_authenticate(None)
        self.assertIn(
            self.client.post('/api/analytics/', {}, format='json').status_code, [401, 403]
        )

    def test_counts_workout_occurrences_and_completed_exercises_without_timing(self):
        session = self.session()
        for name, category, dropped in [
            ('Hangs', 'Strength', False),
            ('Hangs', 'Strength', False),
            ('PT', 'Recovery', False),
            ('Skipped', 'Strength', True),
        ]:
            SessionWorkout.objects.create(
                session=session,
                name=name,
                category=category,
                dropped=dropped,
                exercises=[
                    {'id': 'a', 'name': 'Hangs', 'activity': 'hangboarding'},
                    {'id': 'b', 'name': 'Other', 'activity': 'strength'},
                ],
                results=[{'done': True}, {'done': False}],
            )
        for group, expected, unit in [
            ('workout', {'Hangs': 2, 'PT': 1}, 'workouts'),
            ('category', {'Strength': 2, 'Recovery': 1}, 'workouts'),
            ('activity', {'Hangboarding': 3}, 'exercises'),
            ('exercise', {'Hangs': 3}, 'exercises'),
            ('week', {'2026-12-07': 3}, 'workouts'),
        ]:
            response = self.client.post(
                '/api/analytics/',
                {'metric': 'count', 'group': group, 'end': '2026-12-31'},
                format='json',
            )
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(
                {row['label']: row['value'] for row in response.data['data']}, expected
            )
            self.assertEqual(response.data['unit'], unit)

    def test_independent_widget_periods_round_trip_and_validation(self):
        keys = ['next', 'upcoming', 'progress', 'summary', 'goal', 'prs', 'history']
        settings = {
            'period': '28days',
            'start': None,
            'end': None,
            'order': keys,
            'visible': keys,
            'widgetPeriods': {
                'summary': {'period': 'month', 'start': None, 'end': None},
                'chart:one': {'period': 'custom', 'start': '2026-11-01', 'end': '2026-11-30'},
            },
        }
        response = self.client.put('/api/dashboard-preferences/', settings, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(self.client.get('/api/dashboard-preferences/').data, settings)
        settings['widgetPeriods']['chart:one']['end'] = '2026-10-01'
        self.assertEqual(
            self.client.put('/api/dashboard-preferences/', settings, format='json').status_code, 400
        )
        self.assertEqual(
            self.client.get('/api/dashboard-preferences/').data['widgetPeriods']['summary'][
                'period'
            ],
            'month',
        )

    def test_separate_indicator_settings(self):
        keys = ['next', 'upcoming', 'progress', 'sessions', 'time', 'rpe', 'goal', 'prs', 'history']
        settings = {
            'period': '28days',
            'start': None,
            'end': None,
            'order': keys,
            'visible': keys,
            'widths': {'sessions': 'third', 'time': 'third', 'rpe': 'third'},
            'widgetPeriods': {'rpe': {'period': 'week', 'start': None, 'end': None}},
        }
        settings['charts'] = [
            dict(
                id='board',
                title='Projects',
                metric='count',
                group='scope',
                type='bar',
                discipline='bouldering',
                medium='board',
                board='kilter',
                scope='4x4',
            )
        ]
        response = self.client.put('/api/dashboard-preferences/', settings, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(self.client.get('/api/dashboard-preferences/').data, settings)

    def chart(self, metric, group):
        response = self.client.post(
            '/api/analytics/',
            {'metric': metric, 'group': group, 'end': '2026-12-31'},
            format='json',
        )
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def test_single_workout_total_needs_no_exercise_timer(self):
        session = self.session(actual_minutes=45)
        SessionWorkout.objects.create(session=session, name='Hangs', category='Strength')
        for group, label in [('workout', 'Hangs'), ('category', 'Strength')]:
            result = self.chart('time', group)
            self.assertEqual(result['data'], [{'label': label, 'value': 45, 'count': 1}])
            self.assertEqual(result['allocated_minutes'], 45)
            self.assertEqual(result['unallocated_minutes'], 0)
        self.assertEqual(
            self.chart('count', 'workout')['data'], [{'label': 'Hangs', 'value': 1, 'count': 1}]
        )

    def test_legacy_snapshot_counts_and_totals_without_database_mutation(self):
        self.session(
            actual_minutes=20,
            exercises=[{'name': 'Repeaters', 'activity': 'hangboarding'}],
            results=[{'done': True}],
        )
        self.assertEqual(self.chart('time', 'workout')['data'][0]['value'], 20)
        self.assertEqual(
            self.chart('count', 'workout')['data'], [{'label': 'Training', 'value': 1, 'count': 1}]
        )
        self.assertEqual(self.chart('count', 'activity')['data'][0]['label'], 'Hangboarding')
        self.assertEqual(SessionWorkout.objects.count(), 0)

    def test_ambiguous_multi_workout_time_stays_unallocated(self):
        session = self.session(
            timer={'started_at': 1000, 'elapsed_ms': 300000, 'exercise_ms': {'hang': 60000}}
        )
        SessionWorkout.objects.create(
            session=session,
            name='Hangs',
            category='Strength',
            exercises=[{'id': 'hang', 'name': 'Repeaters', 'activity': 'hangboarding'}],
        )
        SessionWorkout.objects.create(session=session, name='PT', category='Recovery', dropped=True)
        result = self.chart('time', 'workout')
        self.assertEqual(
            {r['label']: r['value'] for r in result['data']}, {'Hangs': 1, 'Unallocated time': 4}
        )
        self.assertEqual(result['allocated_minutes'] + result['unallocated_minutes'], 5)
        self.assertEqual(
            self.chart('count', 'workout')['data'], [{'label': 'Hangs', 'value': 1, 'count': 1}]
        )

    def test_partial_single_workout_timing_does_not_double_count(self):
        session = self.session(
            timer={'started_at': 1000, 'elapsed_ms': 300000, 'exercise_ms': {'hang': 60000}}
        )
        SessionWorkout.objects.create(
            session=session,
            name='Hangs',
            category='Strength',
            exercises=[{'id': 'hang', 'name': 'Repeaters', 'activity': 'hangboarding'}],
        )
        result = self.chart('time', 'workout')
        self.assertEqual([(r['label'], r['value']) for r in result['data']], [('Hangs', 5)])
        self.assertEqual(result['unallocated_minutes'], 0)
