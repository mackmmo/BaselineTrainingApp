from django.contrib.auth.models import User
from rest_framework.test import APITestCase


class WorkoutSharingTests(APITestCase):
    def test_shared_library_and_ownership(self):
        author = User.objects.create_user('author')
        reader = User.objects.create_user('reader')
        library = '/api/workouts/shared/'
        self.assertEqual(self.client.get(library).status_code, 403)
        self.client.force_authenticate(author)
        payload = {
            'name': 'Pull',
            'category': 'Strength',
            'minutes': 20,
            'creator': 'reader',
            'exercises': [{'name': 'Row', 'target': '8 reps'}],
        }
        created = self.client.post('/api/workouts/', payload, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        self.assertFalse(created.data['is_shared'])
        url = f'/api/workouts/{created.data["id"]}/'
        self.client.force_authenticate(reader)
        self.assertEqual(self.client.get(library).data, [])
        self.client.force_authenticate(author)
        self.client.patch(url, {'is_shared': True}, format='json')
        self.assertEqual(self.client.get(library).data, [])
        self.client.force_authenticate(reader)
        (shared,) = self.client.get(library).data
        self.assertEqual(shared['creator'], 'author')
        self.assertEqual(self.client.get('/api/workouts/').data, [])
        self.assertEqual(
            self.client.patch(url, {'name': 'Overwrite'}, format='json').status_code, 404
        )
        self.assertEqual(self.client.delete(url).status_code, 404)
        copy = self.client.post('/api/workouts/', {**shared, 'is_shared': False}, format='json')
        self.assertEqual(copy.status_code, 201, copy.data)
        self.assertEqual(copy.data['creator'], 'reader')
        self.client.force_authenticate(author)
        self.client.patch(url, {'is_shared': False}, format='json')
        self.client.force_authenticate(reader)
        self.assertEqual(self.client.get(library).data, [])
        self.assertEqual(self.client.get('/api/workouts/').data[0]['name'], 'Pull')
