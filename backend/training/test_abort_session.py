from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Session,SessionWorkout

class AbortSessionTests(TestCase):
    def test_abort_resets_progress_and_preserves_plan(self):
        user=User.objects.create_user('abort-owner')
        client=APIClient();client.force_authenticate(user)
        exercises=[{'id':'a','name':'Pull-ups','target':'3 sets','activity':'strength'}]
        for kind in ['training','climbing']:
            session=Session.objects.create(user=user,date='2026-12-11',name='Today',category='Strength',minutes=30,status='in_progress',kind=kind,climbing_location='indoor' if kind=='climbing' else '',climbing_type='bouldering' if kind=='climbing' else '',exercises=exercises if kind=='training' else [],results=[{'done':True,'actual':'5'}] if kind=='training' else [],timer={'elapsed_ms':4000,'running_since':100,'exercise_ms':{'a':4000}},actual_minutes=1,effort=7,notes='Planned note')
            if kind=='training':
                block=SessionWorkout.objects.create(session=session,name='Pulling',category='Strength',minutes=30,exercises=exercises,results=session.results)
            url=f'/api/sessions/{session.id}/abort/'
            response=client.post(url,{},format='json')
            self.assertEqual(response.status_code,200,response.data)
            session.refresh_from_db()
            self.assertEqual(session.status,'planned');self.assertEqual(session.minutes,30)
            self.assertEqual(str(session.date),'2026-12-11');self.assertEqual(session.notes,'Planned note')
            self.assertEqual(session.timer['elapsed_ms'],0);self.assertIsNone(session.timer['running_since'])
            self.assertNotIn('exercise_ms',session.timer);self.assertIsNone(session.actual_minutes);self.assertIsNone(session.effort)
            if kind=='training':
                block.refresh_from_db();self.assertEqual(block.exercises,exercises)
                self.assertEqual(block.results,[{'done':False,'actual':''}]);self.assertEqual(session.results,block.results)
            self.assertEqual(client.post(url,{},format='json').status_code,200)
            session.status='completed';session.save()
            self.assertEqual(client.post(url,{},format='json').status_code,400)
            client.force_authenticate(User.objects.create_user('other-'+kind))
            self.assertEqual(client.post(url,{},format='json').status_code,404)
            client.force_authenticate(user)
