from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Session


class ClimbingSessionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user('climber')
        self.client.force_authenticate(self.user)

    def create(self, location='indoor', style='bouldering'):
        return self.client.post(
            '/api/sessions/',
            {
                'date': '2026-12-10',
                'kind': 'climbing',
                'climbing_location': location,
                'climbing_type': style,
            },
            format='json',
        )

    def test_archive_scopes(self):
        for scope, activity, rest in [('4x4', 'bouldering', 120), ('doubles', 'rope', 900)]:
            params = dict(rounds=2, rest=rest)
            if scope == '4x4':
                params['climbs'] = 4
            plan = dict(
                kind='climbing',
                date='2026-12-13',
                climbing_scope=scope,
                scope_params=params,
                minutes=60,
            )
            saved = self.client.post('/api/sessions/', plan, format='json')
            self.assertEqual(saved.status_code, 201, saved.data)
            self.assertEqual(saved.data['climbing_type'], activity)
            self.assertEqual(saved.data['scope_params'], params)
            plan['climbing_type'] = 'rope' if activity == 'bouldering' else 'bouldering'
            self.assertEqual(
                self.client.post('/api/sessions/', plan, format='json').status_code, 400
            )

    def test_standalone_warmups(self):
        for scope, style, low, high in [
            ('rope-warmup', 'rope', '5.7', '5.10a'),
            ('boulder-warmup', 'bouldering', 'V1', 'V4'),
            ('wall-crawl', 'bouldering', 'VB', 'V0'),
            ('wall-crawl', 'rope', '5.6', '5.8'),
        ]:
            params = dict(grade_from=low, grade_to=high, rest=60)
            if scope == 'wall-crawl':
                params.update(rounds=2, round_seconds=50, intensity='7/10')
            plan = dict(
                kind='climbing',
                date='2026-12-13',
                climbing_scope=scope,
                climbing_type=style,
                scope_params=params,
                minutes=20,
            )
            saved = self.client.post('/api/sessions/', plan, format='json')
            self.assertEqual(saved.status_code, 201, saved.data)
            self.assertEqual(saved.data['scope_params'], params)
            self.assertEqual(saved.data['minutes'], 3 if scope == 'wall-crawl' else 20)
            params.update(grade_from=high, grade_to=low)
            self.assertEqual(
                self.client.post('/api/sessions/', plan, format='json').status_code, 400
            )

    def test_scope_before_medium(self):
        plan = dict(
            kind='climbing',
            date='2026-12-13',
            climbing_scope='limit',
            scope_params=dict(
                target_grade='V9', time_duration_at_limit=45, rest_between_limit_attempts=180
            ),
            load_previous=True,
            minutes=60,
        )
        post = lambda **kw: self.client.post('/api/sessions/', {**plan, **kw}, format='json')
        self.assertEqual(post(start_now=True).status_code, 400)
        self.assertEqual(post(climbing_type='rope').status_code, 400)
        self.assertEqual(post(scope_params={'climbs': 0}).status_code, 400)
        row = post().data
        self.assertEqual(row['climbing_type'], 'bouldering')
        self.assertEqual(row['climbing_location'], '')
        url = f'/api/sessions/{row["id"]}/'
        self.assertEqual(
            self.client.patch(url, {'status': 'in_progress'}, format='json').status_code, 400
        )
        setup = dict(status='in_progress', climbing_location='board', board_type='kilter')
        live = self.client.patch(url, setup, format='json').data
        self.assertEqual(live['scope_params'], plan['scope_params'])
        self.assertEqual(live['minutes'], 45)
        self.assertEqual(post(scope_params={'target_grade': '5.12a'}).status_code, 400)
        self.assertEqual(live['climbs'], [])
        self.assertEqual(post(**setup, start_now=True).data['scope_name'], 'Limit bouldering')

    def test_custom_scope_snapshot_and_privacy(self):
        exercise = dict(
            activity='route_climbing',
            name='Long routes',
            target='3 routes',
            scoped=True,
            scope_params={'climbs': 3},
        )
        row = self.client.post('/api/exercises/', {'exercise': exercise}, format='json').data
        plan = dict(kind='climbing', date='2026-12-13', climbing_scope=f'custom:{row["id"]}')
        saved = self.client.post('/api/sessions/', plan, format='json').data
        self.assertEqual(saved['scope_params'], {'climbs': 3})
        self.assertEqual(saved['climbing_type'], 'rope')
        self.client.force_authenticate(User.objects.create_user('different-climber'))
        self.assertEqual(self.client.post('/api/sessions/', plan, format='json').status_code, 400)
        self.client.force_authenticate(self.user)
        self.client.delete(f'/api/exercises/{row["id"]}/')
        patch = dict(climbing_type='sport', climbing_location='outdoor', status='in_progress')
        live = self.client.patch(f'/api/sessions/{saved["id"]}/', patch, format='json').data
        self.assertEqual(live['scope_name'], 'Long routes')

    def test_route_logs_ignore_legacy_checks(self):
        session = self.create().data
        url = f'/api/sessions/{session["id"]}/'
        row = dict(
            grade='V5', grade_system='v', outcome='attempted', check={'at': 9000, 'elapsed': 3000}
        )
        self.assertEqual(self.client.patch(url, {'climbs': [row]}, format='json').status_code, 200)
        stored = Session.objects.get(pk=session['id']).climbs[0]
        self.assertEqual(stored['outcome'], 'attempted')
        self.assertNotIn('check', stored)
        # Old rows can still be read without exposing a per-route timestamp.
        Session.objects.filter(pk=session['id']).update(climbs=[row])
        self.assertNotIn('check', self.client.get(url).data['climbs'][0])

    def test_unplanned_abort_after_reload(self):
        live = self.client.post(
            '/api/sessions/',
            dict(
                date='2026-12-10',
                kind='climbing',
                climbing_location='board',
                climbing_type='bouldering',
                board_type='kilter',
                start_now=True,
            ),
            format='json',
        )
        url = f'/api/sessions/{live.data["id"]}/'
        self.assertTrue(self.client.get(url).data['unplanned'])
        self.client.force_authenticate(User.objects.create_user('other'))
        self.assertEqual(self.client.post(url + 'abort/').status_code, 404)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post(url + 'abort/').status_code, 204)
        self.assertFalse(Session.objects.filter(user=self.user).exists())

    def test_board_suggestions_scoped_and_edits_update_analytics(self):
        payload = dict(
            date='2026-12-10',
            kind='climbing',
            climbing_location='board',
            climbing_type='bouldering',
        )

        def create(board):
            result = self.client.post(
                '/api/sessions/', dict(payload, board_type=board, start_now=True), format='json'
            )
            return f'/api/sessions/{result.data["id"]}/', result.data['timer']

        url, timer = create('kilter')
        problem = dict(
            name='Big Pull',
            grade_system='v',
            grade='V4',
            tags=['Body Tension', 'Warmup'],
            outcome='flash',
        )
        timer.update(elapsed_ms=901000, running_since=None, stopped_at=timer['started_at'] + 901000)
        done = self.client.patch(
            url,
            dict(
                timer=timer,
                status='completed',
                actual_minutes=15,
                effort=5,
                climbs=[problem, dict(problem, grade='V5')],
            ),
            format='json',
        )
        self.assertEqual(done.status_code, 200, done.data)
        self.assertEqual(self.client.post(url + 'abort/').status_code, 400)
        query = 'route-names/?q=pULL'
        self.assertEqual(self.client.get(create('tension')[0] + query).data, [])
        self.client.force_authenticate(User.objects.create_user('other'))
        self.assertEqual(self.client.get(create('kilter')[0] + query).data, [])
        self.client.force_authenticate(self.user)
        self.assertEqual(
            self.client.get(create('kilter')[0] + query).data,
            [dict(name='Big Pull', grade='V5', tags=problem['tags'])],
        )
        edit = self.client.patch(url, dict(effort=7, actual_minutes=15), format='json')
        self.assertEqual(edit.data['timer']['elapsed_ms'], 901000)
        self.client.patch(url, dict(actual_minutes=35, climbs=[problem]), format='json')
        saved = self.client.get(url).data
        self.assertEqual(
            (saved['effort'], saved['actual_minutes'], saved['climbs'][0]['grade']), (7, 35, 'V4')
        )
        stats = self.client.post(
            '/api/analytics/',
            dict(metric='time', group='activity', end='2026-12-10'),
            format='json',
        )
        self.assertEqual(stats.data['data'][0]['value'], 35)

    def test_board_planning_and_live_log(self):
        gym = self.create().data
        payload = dict(
            date='2026-12-10',
            kind='climbing',
            climbing_location='board',
            climbing_type='bouldering',
        )
        for invalid in [
            {},
            {'board_type': 'unknown'},
            {'board_type': 'moon', 'climbing_location': 'indoor'},
            {'board_type': 'moon', 'climbing_type': 'rope'},
        ]:
            self.assertEqual(
                self.client.post(
                    '/api/sessions/', {**payload, **invalid}, format='json'
                ).status_code,
                400,
            )
        for board in ('moon', 'tension', 'kilter', 'spray'):
            planned = self.client.post(
                '/api/sessions/', dict(payload, board_type=board, minutes=75), format='json'
            )
            self.assertEqual(planned.status_code, 201, planned.data)
            self.assertEqual(planned.data['status'], 'planned')
            self.assertEqual(planned.data['board_type'], board)
            self.assertIsNone(planned.data['timer']['running_since'])
            self.assertEqual(planned.data['timer']['elapsed_ms'], 0)
        live = self.client.post(
            '/api/sessions/', dict(payload, board_type='moon', start_now=True), format='json'
        )
        self.assertEqual(live.status_code, 201, live.data)
        self.assertEqual(live.data['status'], 'in_progress')
        self.assertTrue(live.data['timer']['running_since'])
        url = f'/api/sessions/{live.data["id"]}/'
        problem = dict(name='Test', grade_system='v', grade='V6', outcome='flash')
        saved = self.client.patch(url, {'climbs': [problem]}, format='json')
        self.assertEqual(saved.data['timer'], live.data['timer'])
        self.assertEqual(
            self.client.patch(url, {'timer': {'elapsed_ms': 1800000}}, format='json').status_code,
            400,
        )
        timer = dict(
            saved.data['timer'],
            elapsed_ms=1800000,
            running_since=None,
            stopped_at=saved.data['timer']['started_at'] + 1800000,
        )
        done = self.client.patch(
            url, dict(status='completed', effort=6, actual_minutes=30, timer=timer), format='json'
        )
        self.assertEqual(done.data['climbs'][0]['grade'], 'V6')
        after = self.client.patch(
            url, {'climbs': [problem, dict(problem, grade='V7')]}, format='json'
        )
        self.assertEqual(len(after.data['climbs']), 2)
        for key in ('timer', 'status', 'effort', 'actual_minutes'):
            self.assertEqual(after.data[key], done.data[key])
        stats = self.client.post(
            '/api/analytics/',
            dict(metric='time', group='activity', end='2026-12-10'),
            format='json',
        )
        self.assertEqual(stats.data['data'][0]['label'], 'Bouldering')
        self.assertEqual(stats.data['data'][0]['value'], 30)
        self.client.patch(
            f'/api/sessions/{gym["id"]}/',
            dict(status='completed', effort=3, actual_minutes=60),
            format='json',
        )
        for metric, group, expected in [
            ('time', 'activity', 30),
            ('count', 'activity', 1),
            ('sessions', 'day', 1),
            ('rpe', 'day', 6),
        ]:
            query = dict(
                metric=metric, group=group, end='2026-12-10', climbingActivities=['board:moon']
            )
            result = self.client.post('/api/analytics/', query, format='json')
            self.assertEqual([row['value'] for row in result.data['data']], [expected])
        query.update(metric='time', group='activity', climbingActivities=['indoor:bouldering'])
        result = self.client.post('/api/analytics/', query, format='json')
        self.assertEqual(result.data['data'][0]['label'], 'Gym bouldering')

    def test_supported_combinations_have_no_workouts(self):
        for location, styles in [
            ('indoor', ['bouldering', 'rope']),
            ('outdoor', ['bouldering', 'sport', 'trad']),
        ]:
            for style in styles:
                response = self.create(location, style)
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(response.data['workouts'], [])
                self.assertEqual(response.data['exercises'], [])
                self.assertFalse(
                    Session.objects.get(pk=response.data['id']).workout_blocks.exists()
                )
        self.assertEqual(self.create('indoor', 'trad').status_code, 400)
        self.assertEqual(self.create('outdoor', 'rope').status_code, 400)

    def test_complete_with_routes_or_skip_and_analytics(self):
        sessions = [self.create('outdoor', 'sport').data for _ in range(2)]
        for session, climbs in zip(
            sessions,
            [
                [],
                [
                    {
                        'name': 'Test route',
                        'grade': '5.10a',
                        'grade_system': 'yds',
                        'attempts': 2,
                        'quantity': 1,
                        'outcome': 'sent',
                    }
                ],
            ],
        ):
            url = f'/api/sessions/{session["id"]}/'
            response = self.client.patch(
                url,
                {'status': 'completed', 'actual_minutes': 60, 'effort': 6, 'climbs': climbs},
                format='json',
            )
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data['climbs'], climbs)
            self.assertEqual(self.client.get(url).data['workouts'], [])
        response = self.client.post(
            '/api/analytics/',
            {'metric': 'time', 'group': 'activity', 'end': '2026-12-10'},
            format='json',
        )
        self.assertEqual(response.data['data'][0]['label'], 'Route climbing')
        self.assertEqual(response.data['data'][0]['value'], 120)
        self.assertEqual(response.data['unallocated_minutes'], 0)

    def test_validation_ownership_and_type_protection(self):
        session = self.create().data
        url = f'/api/sessions/{session["id"]}/'
        row = {'grade': 'V3', 'grade_system': 'v', 'quantity': 1, 'attempts': 1, 'outcome': 'sent'}
        for payload in [
            {'kind': 'training'},
            {'climbs': [{**row, 'grade': ''}]},
            {'climbs': [{**row, 'grade_system': 'yds'}]},
            {'climbs': [{**row, 'attempts': 0}]},
            {'status': 'completed'},
        ]:
            self.assertEqual(self.client.patch(url, payload, format='json').status_code, 400)
        self.assertEqual(
            self.client.post(
                url + 'workouts/', {'operation': 'add', 'workout_id': 1}, format='json'
            ).status_code,
            400,
        )
        self.client.force_authenticate(User.objects.create_user('other-climber'))
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, {'climbs': [row]}, format='json').status_code, 404)

    def test_climbing_time_and_counts_group_by_type(self):
        # Keep one planned session throughout the day. It must not count.
        self.assertEqual(self.create('indoor', 'bouldering').status_code, 201)
        for location, style, minutes in [
            ('indoor', 'bouldering', 10),
            ('outdoor', 'bouldering', 20),
            ('indoor', 'rope', 30),
            ('outdoor', 'sport', 40),
            ('outdoor', 'trad', 50),
        ]:
            item = self.create(location, style).data
            session = Session.objects.get(pk=item['id'])
            session.status = 'completed'
            session.actual_minutes = minutes
            if style == 'trad':
                # Recorded timer takes precedence over the manual total.
                session.timer = {'started_at': 1000, 'elapsed_ms': 3600000}
            session.save()
        for group in ['activity', 'exercise', 'workout', 'category']:
            for metric, expected in [
                (
                    'time',
                    {
                        'Bouldering': 30,
                        'Rope climbing': 30,
                        'Sport climbing': 40,
                        'Trad climbing': 60,
                    },
                ),
                (
                    'count',
                    {'Bouldering': 2, 'Rope climbing': 1, 'Sport climbing': 1, 'Trad climbing': 1},
                ),
            ]:
                with self.subTest(group=group, metric=metric):
                    if group == 'activity':
                        expected = (
                            {'Bouldering': 30, 'Route climbing': 130}
                            if metric == 'time'
                            else {'Bouldering': 2, 'Route climbing': 3}
                        )
                    result = self.client.post(
                        '/api/analytics/',
                        {'metric': metric, 'group': group, 'end': '2026-12-10'},
                        format='json',
                    ).data
                    self.assertEqual(
                        {row['label']: row['value'] for row in result['data']}, expected
                    )
                    self.assertEqual(result['unallocated_minutes'], 0)
                    self.assertEqual(result['unit'], 'min' if metric == 'time' else 'activities')
        for metric, total in [('time', 160), ('count', 5)]:
            result = self.client.post(
                '/api/analytics/',
                {'metric': metric, 'group': 'week', 'end': '2026-12-10'},
                format='json',
            ).data
            self.assertEqual(result['data'][0]['value'], total)

    def test_mixed_workouts_and_climbing_counts_and_filters(self):
        from .models import SessionWorkout

        item = self.create('outdoor', 'sport').data
        climb = Session.objects.get(pk=item['id'])
        climb.status = 'completed'
        climb.actual_minutes = 30
        climb.save()
        training = Session.objects.create(
            user=self.user,
            date='2026-12-10',
            name='Strength',
            category='Strength',
            minutes=20,
            actual_minutes=20,
            status='completed',
        )
        SessionWorkout.objects.create(session=training, name='Strength', category='Strength')
        result = self.client.post(
            '/api/analytics/',
            {'metric': 'count', 'group': 'workout', 'end': '2026-12-10'},
            format='json',
        ).data
        self.assertEqual(
            {r['label']: r['value'] for r in result['data']}, {'Strength': 1, 'Sport climbing': 1}
        )
        self.assertEqual(result['unit'], 'entries')
        result = self.client.post(
            '/api/analytics/',
            {'metric': 'time', 'group': 'workout', 'end': '2026-12-10'},
            format='json',
        ).data
        self.assertEqual(sum(r['value'] for r in result['data']), 50)
        result = self.client.post(
            '/api/analytics/',
            {'metric': 'count', 'group': 'workout', 'start': '2026-12-11', 'end': '2026-12-12'},
            format='json',
        ).data
        self.assertEqual(result['data'], [])
        self.client.force_authenticate(User.objects.create_user('analytics-other'))
        self.assertEqual(
            self.client.post(
                '/api/analytics/',
                {'metric': 'count', 'group': 'workout', 'end': '2026-12-10'},
                format='json',
            ).data['data'],
            [],
        )

    def test_route_grades_and_outcomes(self):
        item = self.create('indoor', 'rope').data
        url = f'/api/sessions/{item["id"]}/'
        row = {'grade_system': 'yds', 'grade': '5.6', 'outcome': 'redpoint'}
        for grade in ['5.6', '5.9', '5.10a', '5.14d']:
            for outcome in ['attempted', 'flash', 'onsight', 'redpoint']:
                response = self.client.patch(
                    url, {'climbs': [{**row, 'grade': grade, 'outcome': outcome}]}, format='json'
                )
                self.assertEqual(response.status_code, 200, response.data)
                self.assertEqual(response.data['climbs'][0]['outcome'], outcome)
        for grade in ['5.5', '5.10', '5.14e', '5.15a', 'V4']:
            self.assertEqual(
                self.client.patch(
                    url, {'climbs': [{**row, 'grade': grade}]}, format='json'
                ).status_code,
                400,
            )
        self.assertEqual(
            self.client.patch(
                url, {'climbs': [{**row, 'grade_system': 'french', 'grade': '6a'}]}, format='json'
            ).status_code,
            400,
        )
        boulder = self.create().data
        self.assertEqual(
            self.client.patch(
                f'/api/sessions/{boulder["id"]}/',
                {'climbs': [{'grade_system': 'v', 'grade': 'V4', 'outcome': 'flash'}]},
                format='json',
            ).status_code,
            200,
        )

    def test_historical_grades_survive_unrelated_updates(self):
        item = self.create('outdoor', 'sport').data
        Session.objects.filter(pk=item['id']).update(
            climbs=[
                {
                    'name': 'Old route',
                    'grade_system': 'french',
                    'grade': '6a',
                    'outcome': 'sent',
                    'quantity': 1,
                    'attempts': 1,
                }
            ]
        )
        response = self.client.patch(
            f'/api/sessions/{item["id"]}/', {'notes': 'Retain old grade'}, format='json'
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['climbs'][0]['grade'], '6a')

    def test_climbing_planned_duration_persists_and_is_not_actual_time(self):
        response = self.client.post(
            '/api/sessions/',
            {
                'date': '2026-12-11',
                'kind': 'climbing',
                'climbing_location': 'indoor',
                'climbing_type': 'rope',
                'minutes': 150,
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['minutes'], 150)
        self.assertIsNone(response.data['actual_minutes'])
        url = f'/api/sessions/{response.data["id"]}/'
        response = self.client.patch(url, {'minutes': 75}, format='json')
        self.assertEqual(response.data['minutes'], 75)
        for minutes in [0, -1, 1441]:
            self.assertEqual(
                self.client.patch(url, {'minutes': minutes}, format='json').status_code, 400
            )

    def test_route_tags_persist_validate_and_remain_optional(self):
        from .route_tags import ROUTE_TAGS

        for location, style, grade, system in [
            ('indoor', 'rope', '5.10a', 'yds'),
            ('outdoor', 'bouldering', 'V4', 'v'),
        ]:
            item = self.create(location, style).data
            url = f'/api/sessions/{item["id"]}/'
            row = {
                'name': 'Tagged climb',
                'grade': grade,
                'grade_system': system,
                'tags': ROUTE_TAGS,
            }
            response = self.client.patch(url, {'climbs': [row]}, format='json')
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(self.client.get(url).data['climbs'][0]['tags'], ROUTE_TAGS)
            self.client.patch(url, {'notes': 'Keep tags'}, format='json')
            self.assertEqual(self.client.get(url).data['climbs'][0]['tags'], ROUTE_TAGS)
            response = self.client.patch(
                url, {'climbs': [{**row, 'tags': ['Technical', 'Technical']}]}, format='json'
            )
            self.assertEqual(response.data['climbs'][0]['tags'], ['Technical'])
            for invalid in [['Unknown tag'], 'Technical', [None]]:
                self.assertEqual(
                    self.client.patch(
                        url, {'climbs': [{**row, 'tags': invalid}]}, format='json'
                    ).status_code,
                    400,
                )
            response = self.client.patch(url, {'climbs': [{**row, 'tags': []}]}, format='json')
            self.assertEqual(response.data['climbs'][0]['tags'], [])
