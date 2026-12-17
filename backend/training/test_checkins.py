from datetime import timedelta
from unittest.mock import patch
from django.contrib.auth.models import User
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from .models import Cycle, Session, TrainingCheckIn
from .checkins import due_checkin


class CheckInTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('health-user')
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.today = timezone.now().date()
        self.cycle = Cycle.objects.create(
            user=self.user, name='Cycle', start=self.today, end=self.today + timedelta(days=20)
        )
        self.session = Session.objects.create(
            user=self.user,
            cycle=self.cycle,
            date=self.today,
            name='Training',
            category='Strength',
            minutes=45,
        )
        self.url = f'/api/sessions/{self.session.id}/check-in/'

    def test_measurements_and_preference(self):
        prefs = '/api/health-preferences/'
        answers = {'date': str(self.today), 'recovery': 4, 'new_injury': False}
        for invalid in [{'weight': 0, 'weight_unit': 'kg'}, {'weight': 80}, {'creatine_grams': 2}]:
            self.assertEqual(
                self.client.post('/api/check-ins/', answers | invalid, format='json').status_code,
                400,
            )
        self.client.put(prefs, {'frequency': 'weekly', 'track_creatine': True}, format='json')
        self.assertTrue(
            self.client.put(prefs, {'frequency': 'weekly'}, format='json').data['track_creatine']
        )
        self.assertEqual(
            self.client.post(self.url, answers | {'creatine_grams': -1}, format='json').status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                self.url,
                answers | {'weight': 170, 'weight_unit': 'lb', 'creatine_grams': 2.5},
                format='json',
            ).status_code,
            200,
        )
        row = self.client.post('/api/check-ins/', answers | {'creatine_grams': 0}, format='json')
        self.assertEqual(float(row.data['creatine_grams']), 0)
        self.assertEqual(float(self.client.get('/api/check-ins/').data[1]['creatine_grams']), 2.5)
        weights = self.client.get('/api/check-ins/weights/').data
        self.assertEqual(len(weights), 1)
        self.assertEqual(weights[0]['weight'], 170)
        self.client.force_authenticate(User.objects.create_user('other-lifter'))
        self.assertEqual(self.client.get('/api/check-ins/weights/').data, [])
        self.assertFalse(self.client.get(prefs).data['track_creatine'])

    def test_schedule_stable_and_once_per_cycle_week(self):
        a = due_checkin(self.session, self.today)
        b = due_checkin(self.session, self.today)
        self.assertEqual(a, b)
        self.assertEqual(a['scheduled_date'], self.today)
        response = self.client.post(
            self.url,
            {
                'date': str(self.today),
                'recovery': 4,
                'new_injury': True,
                'injury_notes': 'Elbow',
                'sore_areas': ['forearms', 'forearms'],
            },
            format='json',
        )
        self.assertEqual(response.status_code, 200, response.data)
        row = TrainingCheckIn.objects.get()
        self.assertEqual(row.sore_areas, ['forearms'])
        self.assertIsNone(due_checkin(self.session, self.today))
        self.client.post(self.url, {'date': str(self.today), 'skipped': True}, format='json')
        self.assertEqual(TrainingCheckIn.objects.count(), 1)
        self.assertTrue(due_checkin(self.session, self.today + timedelta(days=7)))
        history = self.client.get('/api/check-ins/').data
        self.assertEqual(history[0]['cycle_name'], 'Cycle')
        self.assertEqual(history[0]['injury_notes'], 'Elbow')

    def test_skip_is_recorded_without_answers_and_does_not_repeat(self):
        response = self.client.post(
            self.url,
            {'date': str(self.today), 'skipped': True, 'recovery': 5, 'new_injury': True},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        row = TrainingCheckIn.objects.get()
        self.assertTrue(row.skipped)
        self.assertIsNone(row.recovery)
        self.assertIsNone(row.new_injury)
        self.assertFalse(self.client.get(self.url, {'date': str(self.today)}).data['due'])

    def test_random_day_from_training_days_and_not_before_due(self):
        Session.objects.create(
            user=self.user,
            cycle=self.cycle,
            date=self.today + timedelta(days=3),
            name='Later',
            category='Strength',
            minutes=45,
        )
        with patch('training.checkins.salted_hmac') as seed:
            seed.return_value.hexdigest.return_value = '1'
            self.assertIsNone(due_checkin(self.session, self.today))
            self.assertEqual(
                due_checkin(self.session, self.today + timedelta(days=3))['scheduled_date'],
                self.today + timedelta(days=3),
            )
        self.session.status = 'in_progress'
        self.session.save()
        self.assertIsNone(due_checkin(self.session, self.today))

    def test_validation_ownership_and_cycle_boundaries(self):
        for body in [
            {'date': str(self.today)},
            {'date': str(self.today), 'recovery': 6, 'new_injury': False},
            {
                'date': str(self.today),
                'recovery': 3,
                'new_injury': False,
                'sore_areas': ['invalid'],
            },
        ]:
            self.assertEqual(self.client.post(self.url, body, format='json').status_code, 400)
        self.assertIsNone(due_checkin(self.session, self.today - timedelta(days=1)))
        self.assertIsNone(due_checkin(self.session, self.cycle.end + timedelta(days=1)))
        self.session.kind = 'climbing'
        self.assertIsNone(due_checkin(self.session, self.today))
        self.client.force_authenticate(User.objects.create_user('not-owner'))
        self.assertEqual(self.client.get(self.url, {'date': str(self.today)}).status_code, 404)
        self.assertEqual(self.client.get('/api/check-ins/').data, [])
        self.client.force_authenticate(None)
        self.assertIn(self.client.get('/api/check-ins/').status_code, [401, 403])

    def test_frequency_preferences_are_owned_and_validated(self):
        self.assertEqual(
            self.client.get('/api/health-preferences/').data,
            {'frequency': 'weekly', 'track_creatine': False},
        )
        self.assertEqual(
            self.client.put(
                '/api/health-preferences/', {'frequency': 'off'}, format='json'
            ).status_code,
            200,
        )
        self.assertIsNone(due_checkin(self.session, self.today))
        self.assertEqual(
            self.client.put(
                '/api/health-preferences/', {'frequency': 'invalid'}, format='json'
            ).status_code,
            400,
        )
        self.client.force_authenticate(User.objects.create_user('other-preferences'))
        self.assertEqual(self.client.get('/api/health-preferences/').data['frequency'], 'weekly')

    def test_daily_and_per_workout_cadence(self):
        from .models import HealthCheckPreference

        pref = HealthCheckPreference.objects.create(user=self.user, frequency='daily')
        self.client.post(self.url, {'date': str(self.today), 'skipped': True}, format='json')
        second = Session.objects.create(
            user=self.user,
            cycle=self.cycle,
            date=self.today,
            name='Another',
            category='Strength',
            minutes=45,
        )
        self.assertIsNone(due_checkin(second, self.today))
        pref.frequency = 'every_workout'
        pref.save()
        self.assertIsNotNone(due_checkin(second, self.today))
        self.assertIsNone(due_checkin(self.session, self.today))

    def test_biweekly_interval_and_multiple_manual_checkins(self):
        from .models import HealthCheckPreference

        pref = HealthCheckPreference.objects.create(user=self.user, frequency='biweekly')
        self.client.post(self.url, {'date': str(self.today), 'skipped': True}, format='json')
        self.assertIsNone(due_checkin(self.session, self.today + timedelta(days=7)))
        self.assertIsNotNone(due_checkin(self.session, self.today + timedelta(days=14)))
        pref.frequency = 'off'
        pref.save()
        self.cycle.delete()
        for _ in range(2):
            response = self.client.post(
                '/api/check-ins/',
                {
                    'date': str(self.today),
                    'recovery': 3,
                    'new_injury': False,
                    'sore_areas': ['shoulders'],
                },
                format='json',
            )
            self.assertEqual(response.status_code, 201, response.data)
            self.assertEqual(response.data['source'], 'manual')
            self.assertIsNone(response.data['cycle'])
            self.assertIsNone(response.data['session'])
        self.assertEqual(TrainingCheckIn.objects.filter(source='manual').count(), 2)
        self.assertEqual(
            self.client.post(
                '/api/check-ins/', {'date': str(self.today), 'skipped': True}, format='json'
            ).status_code,
            400,
        )

    def test_home_due_frequency_and_manual_completion(self):
        url = f'/api/check-ins/due/?date={self.today}'
        for frequency in ['off', 'every_workout']:
            self.client.put('/api/health-preferences/', {'frequency': frequency}, format='json')
            self.assertFalse(self.client.get(url).data['due'])
        for frequency, days in [('daily', 1), ('weekly', 7), ('biweekly', 14)]:
            TrainingCheckIn.objects.all().delete()
            self.client.put('/api/health-preferences/', {'frequency': frequency}, format='json')
            self.assertTrue(self.client.get(url).data['due'])
            saved = self.client.post(
                '/api/check-ins/',
                {'date': str(self.today), 'recovery': 3, 'new_injury': False},
                format='json',
            )
            self.assertEqual(saved.status_code, 201, saved.data)
            self.assertFalse(self.client.get(url).data['due'])
            TrainingCheckIn.objects.update(recorded_date=self.today - timedelta(days=days - 1))
            self.assertFalse(self.client.get(url).data['due'])
            TrainingCheckIn.objects.update(recorded_date=self.today - timedelta(days=days))
            self.assertTrue(self.client.get(url).data['due'])
        self.assertEqual(self.client.get('/api/check-ins/due/?date=bad').status_code, 400)
