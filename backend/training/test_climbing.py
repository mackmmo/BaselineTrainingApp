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
        self.assertEqual(response.data['data'][0]['label'],'Sport climbing')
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

    def test_climbing_time_and_counts_group_by_type(self):
        for location,style,minutes in [('indoor','bouldering',10),('outdoor','bouldering',20),('indoor','rope',30),('outdoor','sport',40),('outdoor','trad',50)]:
            item=self.create(location,style).data
            session=Session.objects.get(pk=item['id'])
            session.status='completed'
            session.actual_minutes=minutes
            if style=='trad':
                # Recorded timer takes precedence over the manual total.
                session.timer={'started_at':1000,'elapsed_ms':3600000}
            session.save()
        self.create('indoor','bouldering')  # Planned sessions do not count.
        for group in ['activity','exercise','workout','category']:
            for metric,expected in [('time',{'Bouldering':30,'Rope climbing':30,'Sport climbing':40,'Trad climbing':60}),('count',{'Bouldering':2,'Rope climbing':1,'Sport climbing':1,'Trad climbing':1})]:
                with self.subTest(group=group,metric=metric):
                    result=self.client.post('/api/analytics/',{'metric':metric,'group':group,'end':'2026-12-10'},format='json').data
                    self.assertEqual({row['label']:row['value'] for row in result['data']},expected)
                    self.assertEqual(result['unallocated_minutes'],0)
                    self.assertEqual(result['unit'],'min' if metric=='time' else 'sessions')
        for metric,total in [('time',160),('count',5)]:
            result=self.client.post('/api/analytics/',{'metric':metric,'group':'week','end':'2026-12-10'},format='json').data
            self.assertEqual(result['data'][0]['value'],total)

    def test_mixed_workouts_and_climbing_counts_and_filters(self):
        from .models import SessionWorkout
        item=self.create('outdoor','sport').data
        climb=Session.objects.get(pk=item['id'])
        climb.status='completed'
        climb.actual_minutes=30
        climb.save()
        training=Session.objects.create(user=self.user,date='2026-12-10',name='Strength',category='Strength',minutes=20,actual_minutes=20,status='completed')
        SessionWorkout.objects.create(session=training,name='Strength',category='Strength')
        result=self.client.post('/api/analytics/',{'metric':'count','group':'workout','end':'2026-12-10'},format='json').data
        self.assertEqual({r['label']:r['value'] for r in result['data']},{'Strength':1,'Sport climbing':1})
        self.assertEqual(result['unit'],'entries')
        result=self.client.post('/api/analytics/',{'metric':'time','group':'workout','end':'2026-12-10'},format='json').data
        self.assertEqual(sum(r['value'] for r in result['data']),50)
        result=self.client.post('/api/analytics/',{'metric':'count','group':'workout','start':'2026-12-11','end':'2026-12-12'},format='json').data
        self.assertEqual(result['data'],[])
        self.client.force_authenticate(User.objects.create_user('analytics-other'))
        self.assertEqual(self.client.post('/api/analytics/',{'metric':'count','group':'workout','end':'2026-12-10'},format='json').data['data'],[])
