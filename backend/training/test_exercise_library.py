from django.contrib.auth.models import User
from rest_framework.test import APITestCase


class ExerciseLibraryTests(APITestCase):
    def test_private_shared_copy_and_unshare(self):
        owner = User.objects.create_user('author')
        reader = User.objects.create_user('reader')
        base = '/api/exercises/'
        shared = base + 'shared/'
        self.assertEqual(self.client.get(shared).status_code, 403)
        self.client.force_authenticate(owner)
        exercise = {
            'name': 'Rows',
            'target': 'Sets: 4',
            'activity': 'strength',
            'prescription': {'sets': '4'},
        }
        created = self.client.post(base, {'creator': 'reader', 'exercise': exercise}, format='json')
        self.assertEqual(created.status_code, 201, created.data)
        url = base + str(created.data['id']) + '/'
        self.client.force_authenticate(reader)
        self.assertEqual(self.client.get(shared).data, [])
        self.client.force_authenticate(owner)
        self.client.patch(url, {'is_shared': True}, format='json')
        self.assertEqual(self.client.get(shared).data, [])
        self.client.force_authenticate(reader)
        (row,) = self.client.get(shared).data
        self.assertEqual(row['creator'], 'author')
        self.assertEqual(row['exercise'], exercise)
        self.assertEqual(self.client.get(base).data, [])
        self.assertEqual(
            self.client.patch(url, {'is_shared': False}, format='json').status_code, 404
        )
        self.assertEqual(self.client.delete(url).status_code, 404)
        copy = self.client.post(base, {'exercise': row['exercise']}, format='json')
        self.assertEqual(copy.data['creator'], 'reader')
        self.assertFalse(copy.data['is_shared'])
        self.client.force_authenticate(owner)
        self.client.put(url, {'exercise': exercise, 'is_shared': False}, format='json')
        self.client.force_authenticate(reader)
        self.assertEqual(self.client.get(shared).data, [])
        self.assertEqual(self.client.get(base).data[0]['exercise'], exercise)
