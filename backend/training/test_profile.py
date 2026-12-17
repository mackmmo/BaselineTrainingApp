from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import UserProfile, Assessment
from .serializers import AnalyticsChartSerializer


class ProfileTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user('profile-owner')
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_profile_updates_are_owned_and_preserve_assessment_weight(self):
        assessment = Assessment.objects.create(
            user=self.user,
            date='2026-12-01',
            protocol='force_sensor',
            measurement='peak_force',
            hand='separate',
            grip='Half crimp',
            edge_mm=20,
            left_load=40,
            right_load=50,
            bodyweight=70,
            unit='kg',
        )
        payload = {
            'first_name': 'Sam',
            'last_name': 'Climber',
            'email': 'sam@example.com',
            'weight': 80,
            'weight_unit': 'kg',
        }
        response = self.client.put('/api/profile/', payload, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['weight'], '80.00')
        self.assertEqual(self.client.get('/api/profile/').data['first_name'], 'Sam')
        assessment.refresh_from_db()
        self.assertEqual(assessment.bodyweight, 70)
        for weight in [0, -1]:
            self.assertEqual(
                self.client.put(
                    '/api/profile/', {**payload, 'weight': weight}, format='json'
                ).status_code,
                400,
            )
        other = User.objects.create_user('another-profile')
        self.client.force_authenticate(other)
        self.assertIsNone(self.client.get('/api/profile/').data['weight'])
        self.assertEqual(UserProfile.objects.filter(user=other).count(), 0)
        self.client.force_authenticate(None)
        self.assertIn(self.client.get('/api/profile/').status_code, [401, 403])

    def test_finger_chart_settings_survive_validation(self):
        fields = {
            'id': 'finger',
            'title': 'Finger strength',
            'metric': 'finger_strength',
            'group': 'day',
            'type': 'line',
            'measurement': 'peak_force',
            'hand_display': 'combined',
            'strength_mode': 'relative',
            'grip': 'Half crimp',
            'edge_mm': 20,
            'unit': 'kg',
        }
        serializer = AnalyticsChartSerializer(data=fields)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(dict(serializer.validated_data), fields)
