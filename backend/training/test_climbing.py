from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient
from .models import Session

class ClimbingSessionTests(TestCase):
    def setUp(self):
        self.client=APIClient()
        self.user=User.objects.create_user('climber')
        self.client.force_authenticate(self.user)

    def create(self, location='indoor', style='bouldering'):
        return self.client.post('/api/sessions/',{'date':'2026-12-10','kind':'climbing','climbing_location':location,'climbing_type':style},format='json')

    def test_supported_combinations_have_no_workouts(self):
        for location,styles in [('indoor',['bouldering','rope']),('outdoor',['bouldering','sport','trad'])]:
            for style in styles:
                response=self.create(location,style)
                self.assertEqual(response.status_code,201,response.data)
                self.assertEqual(response.data['workouts'],[])
                self.assertEqual(response.data['exercises'],[])
                self.assertFalse(Session.objects.get(pk=response.data['id']).workout_blocks.exists())
        self.assertEqual(self.create('indoor','trad').status_code,400)
        self.assertEqual(self.create('outdoor','rope').status_code,400)

    def test_complete_with_routes_or_skip_and_analytics(self):
        for climbs in [[],[{'name':'Test route','grade':'5.10a','grade_system':'yds','attempts':2,'quantity':1,'outcome':'sent'}]]:
            session=self.create('outdoor','sport').data
            url=f"/api/sessions/{session['id']}/"
            response=self.client.patch(url,{'status':'completed','actual_minutes':60,'effort':6,'climbs':climbs},format='json')
            self.assertEqual(response.status_code,200,response.data)
            self.assertEqual(response.data['climbs'],climbs)
            self.assertEqual(self.client.get(url).data['workouts'],[])
        response=self.client.post('/api/analytics/',{'metric':'time','group':'activity','end':'2026-12-10'},format='json')
        self.assertEqual(response.data['data'][0]['label'],'Route climbing')
        self.assertEqual(response.data['data'][0]['value'],120)
        self.assertEqual(response.data['unallocated_minutes'],0)

    def test_validation_ownership_and_type_protection(self):
        session=self.create().data
        url=f"/api/sessions/{session['id']}/"
        row={'grade':'V3','grade_system':'v','quantity':1,'attempts':1,'outcome':'sent'}
        for payload in [{'kind':'training'}, {'climbs':[{**row,'grade':''}]},{'climbs':[{**row,'grade_system':'yds'}]},{'climbs':[{**row,'attempts':0}]},{'status':'completed'}]:
            self.assertEqual(self.client.patch(url,payload,format='json').status_code,400)
        self.assertEqual(self.client.post(url+'workouts/',{'operation':'add','workout_id':1},format='json').status_code,400)
        self.client.force_authenticate(User.objects.create_user('other-climber'))
        self.assertEqual(self.client.get(url).status_code,404)
        self.assertEqual(self.client.patch(url,{'climbs':[row]},format='json').status_code,404)
