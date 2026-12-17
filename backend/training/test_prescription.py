from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from .models import Session
from .session_structure import snapshot, project


class PrescriptionTests(TestCase):
    def test_workout_round_trip_and_session_snapshot(self):
        user = User.objects.create_user('prescription-owner')
        client = APIClient()
        client.force_authenticate(user)
        prescription = {
            'sets': '4',
            'reps': '8–12',
            'rest_seconds': '60–90',
            'unit': 'lb',
            'weight': '20',
            'notes': 'Each side',
        }
        payload = {
            'name': 'Strength',
            'category': 'Strength',
            'minutes': 30,
            'exercises': [
                {
                    'name': 'Row',
                    'target': 'Sets: 4 · Reps: 8–12',
                    'activity': 'strength',
                    'prescription': prescription,
                }
            ],
        }
        response = client.post('/api/workouts/', payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['exercises'][0]['prescription'], prescription)
        from .models import Workout

        workout = Workout.objects.get(pk=response.data['id'])
        session = Session.objects.create(
            user=user, date='2026-12-11', name='Strength', category='Strength', minutes=30
        )
        block = snapshot(session, workout)
        project(session, [block])
        session.refresh_from_db()
        self.assertEqual(session.exercises[0]['prescription'], prescription)
        payload['exercises'][0]['prescription']['sets'] = '5'
        response = client.put(f'/api/workouts/{workout.id}/', payload, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['exercises'][0]['prescription']['sets'], '5')
        block.refresh_from_db()
        self.assertEqual(block.exercises[0]['prescription']['sets'], '4')
