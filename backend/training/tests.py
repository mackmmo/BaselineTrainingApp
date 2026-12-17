from django.contrib.auth.models import User
from django.test import TestCase, Client, override_settings
from rest_framework.test import APIClient
from .models import Workout, Session, Cycle


class TrainingTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('climber', password='TestRock!8451')
        self.other = User.objects.create_user('other', password='TestRock!8451')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.workout = Workout.objects.create(
            user=self.user,
            name='Strength',
            category='Strength',
            minutes=45,
            exercises=[{'name': 'Hangs', 'target': '5 x 10 seconds'}],
        )

    def schedule(self):
        response = self.client.post(
            '/api/sessions/', {'workout_id': self.workout.id, 'date': '2026-11-26'}, format='json'
        )
        self.assertEqual(response.status_code, 201, response.data)
        return response.data['id']

    def test_exercise_configuration_saved_and_snapshotted(self):
        config = {
            'weight': -5,
            'unit': 'kg',
            'sets': 4,
            'reps': 6,
            'hold_seconds': 10,
            'rest_seconds': 90,
            'notes': 'Use pulley',
        }
        response = self.client.patch(
            f'/api/workouts/{self.workout.id}/',
            {'exercises': [{'name': 'Hangs', 'target': 'Original target', 'config': config}]},
            format='json',
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['exercises'][0]['config'], config)
        session_id = self.schedule()
        session = self.client.get(f'/api/sessions/{session_id}/').data
        self.assertEqual(session['exercises'][0]['config'], config)
        self.client.patch(
            f'/api/workouts/{self.workout.id}/',
            {
                'exercises': [
                    {'name': 'Hangs', 'target': 'Changed', 'config': {**config, 'weight': 10}}
                ]
            },
            format='json',
        )
        saved = self.client.get(f'/api/sessions/{session["id"]}/').data
        self.assertEqual(saved['exercises'][0]['config']['weight'], -5)
        invalid = self.client.patch(
            f'/api/workouts/{self.workout.id}/',
            {'exercises': [{'name': 'Hangs', 'target': 'Target', 'config': {'sets': 0}}]},
            format='json',
        )
        self.assertEqual(invalid.status_code, 400)

    def test_workout_timer_persists_and_requires_stop_for_completion(self):
        session_id = self.schedule()
        url = f'/api/sessions/{session_id}/'
        timer = {
            'elapsed_ms': 60000,
            'started_at': 1000,
            'running_since': 61000,
            'stopped_at': None,
            'updated_at': 61000,
        }
        saved = self.client.patch(url, {'timer': timer, 'status': 'in_progress'}, format='json')
        self.assertEqual(saved.status_code, 200, saved.data)
        self.assertEqual(self.client.get(url).data['timer'], {**timer, 'exercise_id': None})
        payload = {
            'results': [{'done': True, 'actual': 'Completed'}],
            'actual_minutes': 2,
            'effort': 5,
            'status': 'completed',
        }
        self.assertEqual(self.client.patch(url, payload, format='json').status_code, 400)
        stopped = {
            **timer,
            'elapsed_ms': 120000,
            'running_since': None,
            'stopped_at': 121000,
            'updated_at': 121000,
        }
        self.assertEqual(
            self.client.patch(url, {**payload, 'timer': stopped}, format='json').status_code, 200
        )
        self.assertEqual(
            self.client.patch(
                url, {'timer': {**stopped, 'elapsed_ms': -1}}, format='json'
            ).status_code,
            400,
        )

    def test_anonymous_cannot_read_workouts(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/workouts/').status_code, 403)

    def test_user_isolation(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get('/api/workouts/').data, [])
        self.assertEqual(
            self.client.patch(
                f'/api/workouts/{self.workout.id}/', {'name': 'changed'}, format='json'
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post(
                '/api/sessions/',
                {'workout_id': self.workout.id, 'date': '2026-11-26'},
                format='json',
            ).status_code,
            404,
        )

    def test_template_snapshot(self):
        pk = self.schedule()
        self.workout.name = 'Changed'
        self.workout.save()
        self.assertEqual(Session.objects.get(pk=pk).name, 'Strength')

    def test_save_and_complete_workout(self):
        pk = self.schedule()
        url = f'/api/sessions/{pk}/'
        self.assertEqual(
            self.client.patch(url, {'status': 'completed'}, format='json').status_code, 400
        )
        payload = {
            'results': [{'done': True, 'actual': '5 x 10s at +5kg'}],
            'actual_minutes': 40,
            'effort': 7,
            'status': 'completed',
        }
        self.assertEqual(self.client.patch(url, payload, format='json').status_code, 200)
        self.assertEqual(Session.objects.get(pk=pk).status, 'completed')
        self.assertEqual(self.client.patch(url, {'effort': 11}, format='json').status_code, 400)

    def test_delete_sessions_in_all_states_preserves_template(self):
        for status in ['planned', 'in_progress', 'completed']:
            pk = self.schedule()
            Session.objects.filter(pk=pk).update(
                status=status,
                results=[{'done': True, 'actual': 'test'}],
                actual_minutes=30,
                effort=5,
            )
            self.assertEqual(self.client.delete(f'/api/sessions/{pk}/').status_code, 204)
            self.assertFalse(Session.objects.filter(pk=pk).exists())
            self.assertTrue(Workout.objects.filter(pk=self.workout.id).exists())
        self.assertEqual(self.client.get('/api/sessions/').data, [])

    def test_cannot_delete_another_users_session(self):
        pk = self.schedule()
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(f'/api/sessions/{pk}/').status_code, 404)
        self.assertTrue(Session.objects.filter(pk=pk).exists())
        self.client.force_authenticate(None)
        self.assertEqual(self.client.delete(f'/api/sessions/{pk}/').status_code, 403)

    def test_cycle_owner_and_dates(self):
        c = Cycle.objects.create(
            user=self.other, name='Private', start='2026-11-01', end='2026-12-01'
        )
        self.assertEqual(
            self.client.post(
                '/api/sessions/',
                {'workout_id': self.workout.id, 'date': '2026-11-26', 'cycle': c.pk},
                format='json',
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                '/api/cycles/',
                {'name': 'Invalid', 'start': '2026-12-01', 'end': '2026-11-01'},
                format='json',
            ).status_code,
            400,
        )

    def test_cycle_colors_and_edit_ownership(self):
        payload = {
            'name': 'Strength block',
            'start': '2026-11-26',
            'end': '2026-12-15',
            'color': '#4267aB',
        }
        created = self.client.post('/api/cycles/', payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data['color'], '#4267aB')
        url = f'/api/cycles/{created.data["id"]}/'
        self.assertEqual(
            self.client.patch(url, {'color': '#ff9900'}, format='json').status_code, 200
        )
        self.assertEqual(self.client.get(url).data['color'], '#ff9900')
        for color in ['red', '#123', '#zzzzzz', 'url(bad)']:
            self.assertEqual(
                self.client.patch(url, {'color': color}, format='json').status_code, 400
            )
        self.assertEqual(
            self.client.patch(url, {'end': '2026-11-01'}, format='json').status_code, 400
        )
        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.patch(url, {'color': '#000000'}, format='json').status_code, 404
        )
        self.assertEqual(
            Cycle.objects.create(
                user=self.user, name='Legacy', start='2026-11-26', end='2026-11-26'
            ).color,
            '#687d52',
        )

    def test_login_requires_csrf(self):
        c = Client(enforce_csrf_checks=True)
        self.assertEqual(
            c.post(
                '/api/auth/',
                {'username': 'climber', 'password': 'TestRock!8451'},
                content_type='application/json',
            ).status_code,
            403,
        )
        token = c.get('/api/auth/').json()['csrf']
        response = c.post(
            '/api/auth/',
            {'username': 'climber', 'password': 'TestRock!8451'},
            content_type='application/json',
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(c.get('/api/auth/').json()['user'], 'climber')
        token = response.json()['csrf']
        self.assertEqual(c.delete('/api/auth/', HTTP_X_CSRFTOKEN=token).status_code, 200)
        self.assertIsNone(c.get('/api/auth/').json()['user'])

    @override_settings(SIGNUP_CODE='friends-only')
    def test_signup_requires_code(self):
        c = Client(enforce_csrf_checks=True)
        token = c.get('/api/auth/').json()['csrf']
        payload = {'username': 'friend', 'password': 'StrongRock!8451', 'register': True}
        self.assertEqual(
            c.post(
                '/api/auth/', payload, content_type='application/json', HTTP_X_CSRFTOKEN=token
            ).status_code,
            403,
        )
        self.assertFalse(User.objects.filter(username='friend').exists())
        payload['signup_code'] = 'friends-only'
        response = c.post(
            '/api/auth/', payload, content_type='application/json', HTTP_X_CSRFTOKEN=token
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['user'], 'friend')
        self.assertIn('no-store', response['Cache-Control'])

    @override_settings(DEBUG=False, SIGNUP_CODE='', SECURE_SSL_REDIRECT=False)
    def test_production_signup_fails_closed_without_code(self):
        response = Client().post(
            '/api/auth/',
            {'username': 'friend', 'password': 'StrongRock!8451', 'register': True},
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 403)
        self.assertFalse(User.objects.filter(username='friend').exists())

    def test_production_serves_frontend_and_api(self):
        from pathlib import Path
        from tempfile import TemporaryDirectory

        with TemporaryDirectory() as tmp:
            Path(tmp, 'index.html').write_text('<html>Baseline</html>')
            Path(tmp, 'app.js').write_text('console.log("Baseline")')
            with override_settings(
                DEBUG=False,
                WHITENOISE_ROOT=tmp,
                WHITENOISE_AUTOREFRESH=False,
                SECURE_SSL_REDIRECT=True,
            ):
                c = Client()
                root = c.get('/', secure=True)
                self.assertEqual(root.status_code, 200)
                self.assertIn(b'Baseline', b''.join(root.streaming_content))
                asset = c.get('/app.js', secure=True)
                self.assertEqual(asset.status_code, 200)
                asset.close()
                self.assertEqual(c.get('/api/health/', secure=True).json(), {'status': 'ok'})
                self.assertEqual(c.get('/api/workouts/', secure=True).status_code, 403)
                self.assertEqual(c.get('/', secure=False).status_code, 301)


class AssessmentTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('assessment-owner')
        self.other = User.objects.create_user('assessment-other')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.payload = {
            'date': '2026-11-26',
            'protocol': 'weighted_hang',
            'hand': 'both',
            'grip': 'Half crimp',
            'edge_mm': 20,
            'duration_seconds': 10,
            'load': 15,
            'unit': 'kg',
            'bodyweight': 70,
            'notes': 'Test',
        }

    def test_crud_and_ownership(self):
        response = self.client.post('/api/assessments/', self.payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        url = f'/api/assessments/{response.data["id"]}/'
        self.assertEqual(self.client.patch(url, {'load': 20}, format='json').status_code, 200)
        self.assertEqual(self.client.get('/api/assessments/').data[0]['load'], '20.00')
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get('/api/assessments/').data, [])
        self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.patch(url, {'load': 30}, format='json').status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.delete(url).status_code, 204)

    def test_validation_and_foreign_cycle(self):
        foreign = Cycle.objects.create(
            user=self.other, name='Other', start='2026-11-01', end='2026-12-01'
        )
        for patch in [
            {'edge_mm': 0},
            {'duration_seconds': -1},
            {'bodyweight': 0},
            {'protocol': 'block_lift', 'load': -2},
            {'load': -80},
            {'unit': 'N'},
            {'cycle': foreign.id},
        ]:
            response = self.client.post(
                '/api/assessments/', {**self.payload, **patch}, format='json'
            )
            self.assertEqual(response.status_code, 400, response.data)
        self.assertEqual(
            self.client.post(
                '/api/assessments/', {**self.payload, 'load': -10}, format='json'
            ).status_code,
            201,
        )

    def test_partial_update_checks_existing_protocol(self):
        created = self.client.post(
            '/api/assessments/', {**self.payload, 'protocol': 'block_lift'}, format='json'
        )
        self.assertEqual(
            self.client.patch(
                f'/api/assessments/{created.data["id"]}/', {'load': -10}, format='json'
            ).status_code,
            400,
        )

    def test_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/assessments/').status_code, 403)
        self.assertEqual(
            self.client.post('/api/assessments/', self.payload, format='json').status_code, 403
        )

    def test_schedule_reschedule_and_complete_assessment(self):
        payload = {**self.payload, 'status': 'planned', 'load': None}
        created = self.client.post('/api/assessments/', payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        url = f'/api/assessments/{created.data["id"]}/'
        self.assertEqual(created.data['status'], 'planned')
        self.assertIsNone(created.data['load'])
        moved = self.client.patch(url, {'date': '2026-12-02'}, format='json')
        self.assertEqual(moved.status_code, 200, moved.data)
        self.assertEqual(moved.data['date'], '2026-12-02')
        self.assertEqual(
            self.client.patch(url, {'status': 'completed'}, format='json').status_code, 400
        )
        complete = self.client.patch(url, {'status': 'completed', 'load': 0}, format='json')
        self.assertEqual(complete.status_code, 200, complete.data)
        self.assertEqual(complete.data['load'], '0.00')
        self.assertEqual(complete.data['id'], created.data['id'])
        self.assertEqual(len(self.client.get('/api/assessments/').data), 1)
        self.assertEqual(self.client.patch(url, {'load': None}, format='json').status_code, 400)

    def test_existing_assessment_creation_defaults_to_completed(self):
        created = self.client.post('/api/assessments/', self.payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data['status'], 'completed')
        self.assertEqual(
            self.client.post(
                '/api/assessments/', {**self.payload, 'load': None}, format='json'
            ).status_code,
            400,
        )

    def test_paired_assessment_results_and_modes(self):
        payload = {
            **self.payload,
            'hand': 'separate',
            'measurement': 'peak_force',
            'protocol': 'force_sensor',
            'load': None,
            'left_load': 42,
            'right_load': 46,
        }
        created = self.client.post('/api/assessments/', payload, format='json')
        self.assertEqual(created.status_code, 201)
        self.assertIsNone(created.data['duration_seconds'])
        self.assertEqual(created.data['left_load'], '42.00')
        self.assertEqual(created.data['right_load'], '46.00')
        url = f'/api/assessments/{created.data["id"]}/'
        self.assertEqual(
            self.client.patch(url, {'left_load': None}, format='json').status_code, 400
        )
        self.assertEqual(self.client.patch(url, {'right_load': -1}, format='json').status_code, 400)
        self.assertEqual(
            self.client.patch(url, {'protocol': 'block_lift'}, format='json').status_code, 400
        )
        self.assertEqual(
            self.client.patch(
                url, {'measurement': 'ten_second', 'duration_seconds': 9}, format='json'
            ).status_code,
            400,
        )
        updated = self.client.patch(
            url,
            {'measurement': 'ten_second', 'duration_seconds': 10, 'left_load': 0},
            format='json',
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['left_load'], '0.00')
        plan = {**payload, 'status': 'planned', 'left_load': None, 'right_load': None}
        self.assertEqual(
            self.client.post('/api/assessments/', plan, format='json').status_code, 400
        )
        scheduled = self.client.post(
            '/api/assessments/', {**plan, 'date': '2027-01-15'}, format='json'
        )
        self.assertEqual(scheduled.status_code, 201)
        scheduled_url = f'/api/assessments/{scheduled.data["id"]}/'
        self.assertEqual(
            self.client.patch(
                scheduled_url, {'status': 'completed', 'left_load': 30}, format='json'
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.patch(
                scheduled_url,
                {'status': 'completed', 'left_load': 30, 'right_load': 32},
                format='json',
            ).status_code,
            200,
        )

    def test_paired_schedule_without_result_fields(self):
        payload = {
            **self.payload,
            'status': 'planned',
            'protocol': 'force_sensor',
            'measurement': 'ten_second',
            'hand': 'separate',
            'duration_seconds': 10,
        }
        payload.pop('load')
        created = self.client.post('/api/assessments/', payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        self.assertIsNone(created.data['left_load'])
        self.assertIsNone(created.data['right_load'])
        url = f'/api/assessments/{created.data["id"]}/'
        self.assertEqual(
            self.client.patch(url, {'date': '2026-12-03'}, format='json').status_code, 200
        )
        self.assertEqual(
            self.client.patch(url, {'status': 'completed'}, format='json').status_code, 400
        )
        completed = self.client.patch(
            url, {'status': 'completed', 'left_load': 31, 'right_load': 33}, format='json'
        )
        self.assertEqual(completed.status_code, 200, completed.data)
        self.assertEqual(completed.data['id'], created.data['id'])


class TrainingGoalTests(TestCase):
    def test_optional_performance_period(self):
        client = APIClient()
        client.force_authenticate(User.objects.create_user('goal-window'))
        payload = dict(name='Trip', date='2027-01-01', performance_start='2026-12-27')
        self.assertEqual(client.post('/api/goals/', payload, format='json').status_code, 400)
        payload['performance_end'] = '2027-01-06'
        saved = client.post('/api/goals/', payload, format='json').data
        self.assertEqual(saved['performance_start'], saved['date'])
        url = f'/api/goals/{saved["id"]}/'
        moved = client.patch(url, {'date': '2027-01-06'}, format='json')
        self.assertEqual(moved.data['performance_start'], '2027-01-06')
        self.assertEqual(client.patch(url, {'date': '2027-01-07'}, format='json').status_code, 400)
        self.assertEqual(
            client.patch(url, {'performance_end': '2026-12-20'}, format='json').status_code, 400
        )
        self.assertEqual(
            client.patch(
                url, {'performance_start': None, 'performance_end': None}, format='json'
            ).status_code,
            200,
        )
        self.assertIsNone(client.get(url).data['performance_end'])

    def test_multiple_goals_are_private_and_legacy_goal_survives(self):
        client = APIClient()
        owner = User.objects.create_user('multiple-goals')
        client.force_authenticate(owner)
        original = dict(name='Project', date='2027-02-28')
        client.put('/api/training-goal/', original, format='json')
        saved = client.post('/api/goals/', dict(name='Trip', date='2027-03-10'), format='json')
        self.assertEqual(saved.status_code, 201, saved.data)
        url = f'/api/goals/{saved.data["id"]}/'
        self.assertEqual(len(client.get('/api/goals/').data), 2)
        self.assertEqual(client.get('/api/training-goal/').data, original)
        client.force_authenticate(User.objects.create_user('different-owner'))
        self.assertEqual(client.get('/api/goals/').data, [])
        self.assertEqual(client.delete(url).status_code, 404)
        client.force_authenticate(owner)
        self.assertEqual(
            client.patch(url, {'date': '2027-03-12'}, format='json').data['date'], '2027-03-12'
        )
        self.assertEqual(client.delete(url).status_code, 204)
        self.assertEqual(len(client.get('/api/goals/').data), 1)

    def test_goal_validation_persistence_and_ownership(self):
        user = User.objects.create_user('goal-owner')
        other = User.objects.create_user('goal-other')
        client = APIClient()
        self.assertEqual(client.get('/api/training-goal/').status_code, 403)
        client.force_authenticate(user)
        self.assertIsNone(client.get('/api/training-goal/').data)
        payload = {'name': 'Spring trip', 'date': '2027-04-01'}
        self.assertEqual(client.put('/api/training-goal/', payload, format='json').status_code, 200)
        self.assertEqual(client.get('/api/training-goal/').data, payload)
        self.assertEqual(
            client.put(
                '/api/training-goal/', {**payload, 'date': 'invalid'}, format='json'
            ).status_code,
            400,
        )
        client.force_authenticate(other)
        self.assertIsNone(client.get('/api/training-goal/').data)
        client.put('/api/training-goal/', {'name': 'Other', 'date': '2027-05-01'}, format='json')
        client.force_authenticate(user)
        self.assertEqual(client.get('/api/training-goal/').data, payload)


class DayOrderingTests(TestCase):
    def setUp(self):
        from .models import Assessment

        self.user = User.objects.create_user('ordering')
        self.other = User.objects.create_user('ordering-other')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.session = Session.objects.create(
            user=self.user,
            date='2026-12-09',
            name='Strength',
            category='Strength',
            minutes=30,
            exercises=[
                {'name': 'Same', 'target': 'First', 'config': {'weight': 10}},
                {'name': 'Same', 'target': 'Second', 'config': {'weight': 20}},
            ],
            results=[{'done': True, 'actual': '10kg'}, {'done': False, 'actual': ''}],
        )
        self.assessment = Assessment.objects.create(
            user=self.user,
            date='2026-12-09',
            protocol='force_sensor',
            measurement='peak_force',
            hand='separate',
            grip='Half crimp',
            edge_mm=20,
            unit='kg',
            status='planned',
        )

    def test_delete_planned_day_only_removes_confirmed_items(self):
        from .models import SessionWorkout, Assessment

        day = self.session.date
        block = SessionWorkout.objects.create(session=self.session, name='Warmup')
        climb = Session.objects.create(
            user=self.user, date=day, kind='climbing', name='Wall Crawl', minutes=2
        )
        for status in ['in_progress', 'completed']:
            Session.objects.create(user=self.user, date=day, status=status, name=status, minutes=10)
        other = Session.objects.create(user=self.other, date=day, name='Private', minutes=10)
        payload = dict(
            date=day,
            sessions=[self.session.id, climb.id],
            assessments=[self.assessment.id],
            workouts=[block.id],
        )

        def remove(**changes):
            return self.client.delete(
                '/api/sessions/planned-day/', {**payload, **changes}, format='json'
            )

        self.assertEqual(remove(workouts=[]).status_code, 400)
        self.assertEqual(remove(assessments=[]).status_code, 400)
        self.assertEqual(remove(sessions=[other.id]).status_code, 400)
        self.assertEqual(remove().status_code, 204)
        self.assertFalse(Assessment.objects.filter(pk=self.assessment.id).exists())
        self.assertFalse(SessionWorkout.objects.filter(pk=block.id).exists())
        self.assertTrue(Session.objects.filter(pk=other.id).exists())
        self.assertCountEqual(
            Session.objects.filter(user=self.user).values_list('status', flat=True),
            ['completed', 'in_progress'],
        )

    def test_delete_planned_day_rejects_started_session_and_respects_cycle(self):
        from .models import Cycle, Assessment

        cycle = Cycle.objects.create(
            user=self.user, name='Block', start=self.session.date, end=self.session.date
        )
        self.session.cycle = cycle
        self.session.status = 'in_progress'
        self.session.save()
        payload = dict(
            date=self.session.date,
            cycle=cycle.id,
            sessions=[self.session.id],
            workouts=[],
            assessments=[],
        )
        url = '/api/sessions/planned-day/'
        self.assertEqual(self.client.delete(url, payload, format='json').status_code, 400)
        self.session.status = 'planned'
        self.session.save()
        self.assertEqual(self.client.delete(url, payload, format='json').status_code, 204)
        self.assertTrue(Assessment.objects.filter(pk=self.assessment.id).exists())

    def test_mixed_day_order_is_saved_and_validated_atomically(self):
        payload = {
            'date': '2026-12-09',
            'items': [f'assessment-{self.assessment.id}', f'session-{self.session.id}'],
        }
        self.assertEqual(
            self.client.put('/api/day-order/', payload, format='json').status_code, 200
        )
        self.assertEqual(self.client.get(f'/api/sessions/{self.session.id}/').data['position'], 1)
        self.assertEqual(
            self.client.get(f'/api/assessments/{self.assessment.id}/').data['position'], 0
        )
        for items in [
            [payload['items'][0]],
            [payload['items'][0]] * 2,
            [payload['items'][1], 'session-99999'],
        ]:
            self.assertEqual(
                self.client.put(
                    '/api/day-order/', {**payload, 'items': items}, format='json'
                ).status_code,
                400,
            )
        self.session.refresh_from_db()
        self.assertEqual(self.session.position, 1)
        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.put('/api/day-order/', payload, format='json').status_code, 400
        )

    def test_workouts_interleave_with_climbing_and_assessment(self):
        from .models import SessionWorkout
        from .session_structure import blocks_for

        first = blocks_for(self.session)[0]
        last = SessionWorkout.objects.create(
            session=self.session,
            name='Lock offs',
            position=1,
            exercises=[{'name': 'Lock off', 'id': 'lock', 'target': '8s'}],
            results=[{'done': True, 'actual': '8s'}],
        )
        climb = Session.objects.create(
            user=self.user, date=self.session.date, kind='climbing', name='Wall Crawl', minutes=2
        )
        items = [
            f'workout-{last.id}',
            f'session-{climb.id}',
            f'assessment-{self.assessment.id}',
            f'workout-{first.id}',
        ]

        def save(keys):
            return self.client.put(
                '/api/day-order/', {'date': self.session.date, 'items': keys}, format='json'
            )

        self.assertEqual(save(items).status_code, 200)
        self.assertEqual(save(items[:-1]).status_code, 400)
        self.assertEqual(save(items + [items[0]]).status_code, 400)
        data = self.client.get(f'/api/sessions/{self.session.id}/').data
        self.assertEqual(
            [(b['id'], b['day_position']) for b in data['workouts']], [(last.id, 0), (first.id, 3)]
        )
        self.assertEqual([r['actual'] for r in data['results']], ['8s', '10kg', ''])
        climb.refresh_from_db()
        self.assessment.refresh_from_db()
        self.assertEqual((climb.position, self.assessment.position), (1, 2))
        self.client.force_authenticate(self.other)
        self.assertEqual(save(items).status_code, 400)

    def test_exercise_reorder_preserves_results_and_configuration(self):
        url = f'/api/sessions/{self.session.id}/'
        response = self.client.patch(url, {'exercise_order': [1, 0]}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['exercises'][0]['config']['weight'], 20)
        self.assertEqual(response.data['results'][1], {'done': True, 'actual': '10kg'})
        for order in [[0, 0], [1], [0, 2]]:
            self.assertEqual(
                self.client.patch(url, {'exercise_order': order}, format='json').status_code, 400
            )
        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.patch(url, {'exercise_order': [0, 1]}, format='json').status_code, 404
        )


class SessionStructureTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('structure')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.template = Workout.objects.create(
            user=self.user,
            name='Strength',
            category='Strength',
            minutes=30,
            exercises=[
                {'name': 'Pull-up', 'target': '5 reps', 'config': {'weight': 5}},
                {'name': 'Push-up', 'target': '10 reps'},
            ],
        )
        created = self.client.post(
            '/api/sessions/', {'workout_id': self.template.id, 'date': '2026-12-10'}, format='json'
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.session = created.data
        self.url = f'/api/sessions/{self.session["id"]}/'

    def test_completed_day_still_blocks_new_assessments_and_allows_results(self):
        day = self.session['date']
        climb = dict(kind='climbing', climbing_location='indoor', climbing_type='bouldering')
        test = dict(
            protocol='force_sensor',
            measurement='peak_force',
            status='planned',
            hand='separate',
            grip='Half crimp',
            edge_mm=20,
            unit='kg',
        )
        assessments = '/api/assessments/'
        existing = self.client.post(assessments, dict(test, date=day), format='json')
        self.assertEqual(existing.status_code, 201, existing.data)
        Session.objects.filter(pk=self.session['id']).update(status='completed')
        blocked = self.client.post(assessments, dict(test, date=day), format='json')
        self.assertEqual(blocked.status_code, 400, blocked.data)
        other = self.client.post(assessments, dict(test, date='2026-12-11'), format='json')
        self.assertEqual(other.status_code, 201, other.data)
        moved = self.client.patch(f'{assessments}{other.data["id"]}/', {'date': day}, format='json')
        self.assertEqual(moved.status_code, 400, moved.data)
        results = dict(status='completed', date=day, left_load=20, right_load=22)
        saved = self.client.patch(f'{assessments}{existing.data["id"]}/', results, format='json')
        self.assertEqual(saved.status_code, 200, saved.data)
        separate = self.client.post(
            '/api/sessions/', dict(climb, date=day, start_now=True), format='json'
        )
        self.assertEqual(separate.status_code, 201, separate.data)

    def test_more_training_after_completion(self):
        day = self.session['date']
        Session.objects.filter(pk=self.session['id']).update(
            status='completed', actual_minutes=37, effort=7
        )
        original = self.client.get(self.url).data
        workout = {'workout_id': self.template.id}
        climb = dict(kind='climbing', climbing_location='indoor', climbing_type='bouldering')
        for payload in [workout, climb]:
            with self.subTest(payload=payload):
                # Start each case with only the finished session on this date.
                created = self.client.post('/api/sessions/', dict(payload, date=day), format='json')
                self.assertEqual(created.status_code, 201, created.data)
                self.assertEqual(created.data['status'], 'planned')
                self.assertNotEqual(created.data['id'], original['id'])
                url = f'/api/sessions/{created.data["id"]}/'
                for date in ['2026-12-11', day]:
                    moved = self.client.patch(url, {'date': date}, format='json')
                    self.assertEqual(moved.status_code, 200, moved.data)
                    self.assertEqual(moved.data['date'], date)
                self.assertEqual(self.client.delete(url).status_code, 204)

        blocked = self.client.post(
            self.url + 'workouts/', dict(workout, operation='add'), format='json'
        )
        self.assertEqual(blocked.status_code, 400, blocked.data)
        extra = self.client.post(
            '/api/sessions/', dict(workout, date=day, start_now=True), format='json'
        )
        self.assertEqual(extra.status_code, 201, extra.data)
        self.assertTrue(extra.data['unplanned'])
        self.assertEqual(self.client.get(self.url).data, original)

    def test_edit_only_selected_snapshot_and_preserve_identity(self):
        added = self.client.post(
            self.url + 'workouts/',
            {'operation': 'add', 'workout_id': self.template.id},
            format='json',
        )
        first, second = added.data['workouts']
        exercise_id = second['exercises'][0]['id']
        change = dict(
            operation='edit_exercise',
            id=second['id'],
            exercise_id=exercise_id,
            exercise=dict(name='Pull-up', target='8 reps', prescription={'reps': '8'}, id='other'),
        )

        def edit(**overrides):
            return self.client.post(self.url + 'workouts/', {**change, **overrides}, format='json')

        self.assertEqual(edit(id=first['id']).status_code, 400)
        self.assertEqual(edit(exercise={}).status_code, 400)
        saved = edit()
        self.assertEqual(saved.status_code, 200, saved.data)
        self.assertEqual(saved.data['exercises'][2]['id'], exercise_id)
        self.assertEqual(saved.data['exercises'][2]['prescription'], {'reps': '8'})
        self.assertEqual(saved.data['exercises'][0]['target'], '5 reps')
        self.template.refresh_from_db()
        self.assertEqual(self.template.exercises[0]['target'], '5 reps')
        self.client.post(
            self.url + 'workouts/', dict(operation='drop', id=second['id']), format='json'
        )
        self.assertEqual(edit().status_code, 400)

    def test_multiple_workouts_drop_preserves_results_and_template(self):
        added = self.client.post(
            self.url + 'workouts/',
            {'operation': 'add', 'workout_id': self.template.id},
            format='json',
        )
        self.assertEqual(added.status_code, 200, added.data)
        self.assertEqual(len(added.data['workouts']), 2)
        self.assertEqual(len(added.data['exercises']), 4)
        self.assertEqual(len({e['id'] for e in added.data['exercises']}), 4)
        first, second = added.data['workouts']
        results = [{'done': True, 'actual': '5 at +5kg'}] + [
            {'done': False, 'actual': ''} for _ in range(3)
        ]
        self.assertEqual(
            self.client.patch(
                self.url, {'results': results, 'status': 'in_progress'}, format='json'
            ).status_code,
            200,
        )
        dropped = self.client.post(
            self.url + 'workouts/', {'operation': 'drop', 'id': first['id']}, format='json'
        )
        self.assertEqual(dropped.status_code, 200, dropped.data)
        self.assertTrue(dropped.data['workouts'][0]['dropped'])
        self.assertEqual(dropped.data['workouts'][0]['results'][0], results[0])
        self.assertEqual(len(dropped.data['exercises']), 2)
        self.assertEqual(dropped.data['exercises'][0]['workout_id'], second['id'])
        self.assertFalse(any(r['done'] for r in dropped.data['results']))
        done = self.client.patch(
            self.url,
            {
                'status': 'completed',
                'results': [{'done': True, 'actual': 'ok'}] * 2,
                'actual_minutes': 30,
                'effort': 6,
            },
            format='json',
        )
        self.assertEqual(done.status_code, 200, done.data)
        self.assertEqual(
            self.client.post(
                self.url + 'workouts/',
                {'operation': 'add', 'workout_id': self.template.id},
                format='json',
            ).status_code,
            400,
        )
        self.template.refresh_from_db()
        self.assertEqual(len(self.template.exercises), 2)

    def test_delete_middle_exercise_keeps_result_alignment_and_ids(self):
        self.client.patch(
            self.url,
            {'results': [{'done': True, 'actual': 'first'}, {'done': False, 'actual': 'second'}]},
            format='json',
        )
        kept_id = self.session['exercises'][1]['id']
        deleted = self.client.patch(self.url, {'delete_exercise': 0}, format='json')
        self.assertEqual(deleted.status_code, 200, deleted.data)
        self.assertEqual(deleted.data['exercises'][0]['id'], kept_id)
        self.assertEqual(deleted.data['results'], [{'done': False, 'actual': 'second'}])
        self.assertEqual(
            self.client.patch(self.url, {'delete_exercise': 9}, format='json').status_code, 400
        )
        last = self.client.patch(self.url, {'delete_exercise': 0}, format='json')
        self.assertEqual(last.status_code, 200, last.data)
        self.assertEqual(last.data['exercises'], [])
        self.assertEqual(self.client.get(self.url).data['exercises'], [])

    def test_ownership_and_cross_workout_reorder(self):
        self.client.post(
            self.url + 'workouts/',
            {'operation': 'add', 'workout_id': self.template.id},
            format='json',
        )
        self.assertEqual(
            self.client.patch(
                self.url, {'exercise_order': [0, 2, 1, 3]}, format='json'
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.patch(
                self.url, {'exercise_order': [1, 0, 3, 2]}, format='json'
            ).status_code,
            200,
        )
        other = User.objects.create_user('structure-other')
        private = Workout.objects.create(
            user=other,
            name='Private',
            category='Strength',
            minutes=20,
            exercises=self.template.exercises,
        )
        self.assertEqual(
            self.client.post(
                self.url + 'workouts/',
                {'operation': 'add', 'workout_id': private.id},
                format='json',
            ).status_code,
            404,
        )
        self.client.force_authenticate(other)
        self.assertEqual(
            self.client.patch(self.url, {'delete_exercise': 0}, format='json').status_code, 404
        )
        self.assertEqual(
            self.client.post(
                self.url + 'workouts/',
                {'operation': 'drop', 'id': self.session['workouts'][0]['id']},
                format='json',
            ).status_code,
            404,
        )


class DashboardPreferenceTests(TestCase):
    def test_preferences_validation_persistence_and_user_isolation(self):
        owner = User.objects.create_user('dashboard-owner')
        other = User.objects.create_user('dashboard-other')
        client = APIClient()
        url = '/api/dashboard-preferences/'
        self.assertEqual(client.get(url).status_code, 403)
        client.force_authenticate(owner)
        self.assertIsNone(client.get(url).data)
        order = ['next', 'upcoming', 'progress', 'summary', 'goal', 'prs', 'history']
        payload = {
            'period': 'custom',
            'start': '2026-12-01',
            'end': '2026-12-09',
            'order': list(reversed(order)),
            'visible': ['summary', 'history'],
        }
        payload.update(
            prActivities=['board:moon'],
            prFields=['flash'],
            charts=[
                dict(
                    id='a',
                    title='Gym',
                    metric='time',
                    group='activity',
                    type='bar',
                    climbingActivities=['indoor:rope'],
                )
            ],
        )
        for invalid in [
            {'prActivities': []},
            {'prFields': ['invalid']},
            {'prActivities': ['board:unknown']},
        ]:
            self.assertEqual(
                client.put(url, {**payload, **invalid}, format='json').status_code, 400
            )
        self.assertEqual(client.put(url, payload, format='json').status_code, 200)
        self.assertEqual(client.get(url).data, payload)
        for update in [
            {'start': '2026-12-10'},
            {'order': ['next']},
            {'visible': ['unknown']},
            {'visible': ['next', 'next']},
        ]:
            self.assertEqual(client.put(url, {**payload, **update}, format='json').status_code, 400)
        self.assertEqual(client.get(url).data, payload)
        client.force_authenticate(other)
        self.assertIsNone(client.get(url).data)


class AnalyticsStorageTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('analytics', password='test-only-password')
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_chart_layout_round_trip(self):
        keys = ['next', 'upcoming', 'progress', 'summary', 'goal', 'prs', 'history']
        settings = {
            'period': 'month',
            'start': None,
            'end': None,
            'order': keys,
            'visible': keys,
            'charts': [
                {
                    'id': 'time',
                    'title': 'Training time',
                    'metric': 'time',
                    'group': 'workout',
                    'type': 'pie',
                }
            ],
            'layout': ['summary', 'chart:time'],
            'widths': {'summary': 'half', 'chart:time': 'half'},
        }
        response = self.client.put('/api/dashboard-preferences/', settings, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(self.client.get('/api/dashboard-preferences/').data, settings)
        self.client.force_authenticate(User.objects.create_user('separate'))
        self.assertIsNone(self.client.get('/api/dashboard-preferences/').data)

    def test_exercise_allocation_round_trip(self):
        w = Workout.objects.create(
            user=self.user,
            name='PT',
            category='Recovery',
            minutes=20,
            exercises=[{'name': 'Shoulder', 'target': '3 sets'}],
        )
        s = self.client.post(
            '/api/sessions/', {'workout_id': w.id, 'date': '2026-12-10'}, format='json'
        ).data
        eid = s['exercises'][0]['id']
        timer = {
            'elapsed_ms': 60000,
            'started_at': 1000,
            'stopped_at': 61000,
            'running_since': None,
            'updated_at': 61000,
            'exercise_id': None,
            'exercise_anchor_ms': 60000,
            'exercise_ms': {eid: 60000},
        }
        timer['checks'] = {eid: {'at': 61000, 'elapsed': 60000}}
        response = self.client.patch(f'/api/sessions/{s["id"]}/', {'timer': timer}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['timer'], timer)
        timer['exercise_ms'][eid] = -1
        self.assertEqual(
            self.client.patch(
                f'/api/sessions/{s["id"]}/', {'timer': timer}, format='json'
            ).status_code,
            400,
        )

    def test_activity_snapshot_and_completed_session_reclassification(self):
        response = self.client.post(
            '/api/workouts/',
            {
                'name': 'Mixed',
                'category': 'Strength',
                'minutes': 20,
                'exercises': [{'name': 'Hangs', 'target': '3 sets', 'activity': 'hangboarding'}],
            },
            format='json',
        )
        self.assertEqual(response.status_code, 201, response.data)
        w = response.data
        session = self.client.post(
            '/api/sessions/', {'workout_id': w['id'], 'date': '2026-12-10'}, format='json'
        ).data
        exercise = session['exercises'][0]
        self.assertEqual(exercise['activity'], 'hangboarding')
        timer = {'exercise_ms': {exercise['id']: 60000}}
        Session.objects.filter(id=session['id']).update(status='completed', timer=timer)
        url = f'/api/sessions/{session["id"]}/workouts/'
        change = {
            'operation': 'classify',
            'exercise_id': exercise['id'],
            'activity': 'physical_therapy',
        }
        changed = self.client.post(url, change, format='json')
        self.assertEqual(changed.status_code, 200, changed.data)
        self.assertEqual(changed.data['exercises'][0]['activity'], 'physical_therapy')
        self.assertEqual(changed.data['timer']['exercise_ms'], timer['exercise_ms'])
        self.assertEqual(
            self.client.get(f'/api/workouts/{w["id"]}/').data['exercises'][0]['activity'],
            'hangboarding',
        )
        self.assertEqual(
            self.client.post(url, {**change, 'activity': 'invalid'}, format='json').status_code, 400
        )
        self.client.force_authenticate(User.objects.create_user('outsider'))
        self.assertEqual(self.client.post(url, change, format='json').status_code, 404)

    def test_activity_backfill_uses_exact_matches_and_preserves_overrides(self):
        from importlib import import_module
        from django.apps import apps
        from django.db import connection
        from types import SimpleNamespace

        migration = import_module('training.migrations.0013_exercise_activities')
        (name, target), activity = next(iter(migration.KNOWN.items()))
        w = Workout.objects.create(
            user=self.user,
            name='Old',
            category='Strength',
            exercises=[
                {'name': name, 'target': target},
                {'name': name, 'target': 'custom target'},
                {'name': name, 'target': target, 'activity': 'recovery'},
            ],
        )
        migration.classify(apps, SimpleNamespace(connection=connection))
        w.refresh_from_db()
        self.assertEqual(
            [e['activity'] for e in w.exercises], [activity, 'unclassified', 'recovery']
        )


class LocalLoginOriginTests(TestCase):
    def test_development_port_5175_and_untrusted_origin(self):
        User.objects.create_user('origin-test', password='OnlyForTests!123')
        c = Client(enforce_csrf_checks=True)
        token = c.get('/api/auth/').json()['csrf']
        response = c.post(
            '/api/auth/',
            {'username': 'origin-test', 'password': 'OnlyForTests!123'},
            content_type='application/json',
            HTTP_X_CSRFTOKEN=token,
            HTTP_ORIGIN='http://127.0.0.1:5175',
        )
        self.assertEqual(response.status_code, 200, response.content)
        blocked = Client(enforce_csrf_checks=True)
        token = blocked.get('/api/auth/').json()['csrf']
        response = blocked.post(
            '/api/auth/',
            {'username': 'origin-test', 'password': 'OnlyForTests!123'},
            content_type='application/json',
            HTTP_X_CSRFTOKEN=token,
            HTTP_ORIGIN='https://untrusted.example',
        )
        self.assertEqual(response.status_code, 403)
        self.assertIn('security check', response.json()['detail'])
