from django.contrib.auth.models import User
from django.test import TestCase, Client
from rest_framework.test import APIClient
from .models import Workout, Session, Cycle

class TrainingTests(TestCase):
    def setUp(self):
        self.user=User.objects.create_user('climber',password='TestRock!8451')
        self.other=User.objects.create_user('other',password='TestRock!8451')
        self.client=APIClient()
        self.client.force_authenticate(self.user)
        self.workout=Workout.objects.create(user=self.user,name='Strength',category='Strength',minutes=45,exercises=[{'name':'Hangs','target':'5 x 10 seconds'}])
    def schedule(self):
        response=self.client.post('/api/sessions/',{'workout_id':self.workout.id,'date':'2026-11-26'},format='json')
        self.assertEqual(response.status_code,201,response.data)
        return response.data['id']
    def test_anonymous_cannot_read_workouts(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/workouts/').status_code,403)
    def test_user_isolation(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get('/api/workouts/').data,[])
        self.assertEqual(self.client.patch(f'/api/workouts/{self.workout.id}/',{'name':'changed'},format='json').status_code,404)
        self.assertEqual(self.client.post('/api/sessions/',{'workout_id':self.workout.id,'date':'2026-11-26'},format='json').status_code,404)
    def test_template_snapshot(self):
        pk=self.schedule()
        self.workout.name='Changed'
        self.workout.save()
        self.assertEqual(Session.objects.get(pk=pk).name,'Strength')
    def test_save_and_complete_workout(self):
        pk=self.schedule()
        url=f'/api/sessions/{pk}/'
        self.assertEqual(self.client.patch(url,{'status':'completed'},format='json').status_code,400)
        payload={'results':[{'done':True,'actual':'5 x 10s at +5kg'}],'actual_minutes':40,'effort':7,'status':'completed'}
        self.assertEqual(self.client.patch(url,payload,format='json').status_code,200)
        self.assertEqual(Session.objects.get(pk=pk).status,'completed')
        self.assertEqual(self.client.patch(url,{'effort':11},format='json').status_code,400)
    def test_cycle_owner_and_dates(self):
        c=Cycle.objects.create(user=self.other,name='Private',start='2026-11-01',end='2026-12-01')
        self.assertEqual(self.client.post('/api/sessions/',{'workout_id':self.workout.id,'date':'2026-11-26','cycle':c.pk},format='json').status_code,400)
        self.assertEqual(self.client.post('/api/cycles/',{'name':'Invalid','start':'2026-12-01','end':'2026-11-01'},format='json').status_code,400)
    def test_login_requires_csrf(self):
        c=Client(enforce_csrf_checks=True)
        self.assertEqual(c.post('/api/auth/',{'username':'climber','password':'TestRock!8451'},content_type='application/json').status_code,403)
        token=c.get('/api/auth/').json()['csrf']
        response=c.post('/api/auth/',{'username':'climber','password':'TestRock!8451'},content_type='application/json',HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code,200)
        self.assertEqual(c.get('/api/auth/').json()['user'],'climber')
        token=response.json()['csrf']
        self.assertEqual(c.delete('/api/auth/',HTTP_X_CSRFTOKEN=token).status_code,200)
        self.assertIsNone(c.get('/api/auth/').json()['user'])
