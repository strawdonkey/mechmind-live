"""Isolated admin replay, with synthetic images and no network."""
import json
from unittest import TestCase
from unittest.mock import Mock
from test_workshop import load_worker,generate

class Studio(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate'))
        w.OL='http://vision'
        w.MODEL='test'
        w.locations=w.Places(':memory:')
        self.addCleanup(w.locations.db.close)
        w.watch24=w.Watch24(w.locations)
        w.verify=w.Verifier(w.locations)
        w.call=Mock()
        self.st=w.studio25
        self.st.launch=lambda fn,a:fn(a)
        self.st.expire=lambda key:None
        self.meta=dict(camera=w.CAM,label='person',id='1730000000.4-random',has_clip=True,start_time=1730000000.4,end_time=1730000015.5)
        self.a=dict(mode='prepare',uid=self.meta['id'],camera=w.CAM,offset=1,length=12,frames=8)
    def test_vehicle_description_and_model(self):
        w=self.w
        text='A vehicle moves past the doorway. '*18
        imgs=[str(i) for i in range(10)]
        w.call.return_value={'message':{'content':json.dumps({'beskrivning':text})}}
        answer=w.ask('Describe',imgs,['beskrivning'])
        self.assertEqual(answer['beskrivning'],text[:500])
        body=w.call.call_args.args[1]
        self.assertEqual(body['model'],w.MODEL)
        self.assertFalse(body['think'])
        self.assertEqual(body['messages'][0]['images'],imgs)
        self.assertEqual(body['options']['num_predict'],640)
        self.assertEqual(self.st.request(dict(mode='catalog'),'read')['model'],w.MODEL)

    def test_isolation(self):
        w=self.w
        imgs=[str(i) for i in range(8)]
        w.frames25=Mock(return_value=imgs)
        w.call.return_value=self.meta
        token=self.st.request(self.a,'preview')['ticket']
        w.frames25.assert_called_once_with(w.CAM,1730000002,12,8)
        self.assertEqual(self.st.request(dict(mode='images',ticket=token),'read')['images'],imgs)
        w.call.reset_mock()
        w.call.return_value={'message':{'content':json.dumps(dict(action='walk',travel='none',observation='Walking',evidence='1-5'))}}
        r=self.st.request(dict(mode='compare',ticket=token,A='first',B='second',context='yard'),'preview')
        self.assertTrue(r['started'])
        self.assertEqual(w.call.call_count,2)
        for args in w.call.call_args_list:
            self.assertFalse(args.args[1]['think'])
            self.assertEqual(args.args[1]['options']['num_predict'],640)
            self.assertEqual(args.args[1]['messages'][0]['images'],imgs)
        a=dict(mode='grade',ticket=token,risk='normal',clock='23:00',day=0,presence='away',visits=1)
        self.assertEqual(self.st.request(a,'read')['grades']['A'][0],1)
        self.assertEqual(self.st.request(dict(a,presence='present'),'read')['grades']['B'][0],0)
        self.assertFalse(self.st.request(dict(a,clock='11:00'),'read')['scheduled'])
        self.assertEqual(w.call.call_count,2)
        self.assertEqual(w.watch24.request({},'read')['total'],0)
        self.assertTrue(w.jobs.empty())
    def test_scope(self):
        for bad in [dict(camera='other'),dict(frames=11),dict(length=13),dict(offset=-1),dict(uid='../')]:
            self.assertEqual(self.st.request(dict(self.a,**bad),'preview')['error'],'invalid')
        self.assertEqual(self.st.request(dict(mode='images',ticket='fake'),'read')['error'],'expired')
        self.w.call.assert_not_called()
        self.assertIsNone(self.w.event25(dict(self.meta,has_clip=False),self.w.CAM))
    def test_presence(self):
        w=self.w
        a=dict(camera=w.CAM,zone='walk',risk='normal',policy='awayOnly')
        p=w.valid24(dict(w.default24(),ai=True,staff=True,areas=[a]))
        self.assertFalse(w.zone_ai25(p,[a],'present'))
        for state in ('away','uncertain','unknown'):
            self.assertTrue(w.zone_ai25(p,[a],state))
        self.assertTrue(w.zone_ai25(p,[dict(a,risk='critical')],'present'))
        self.assertFalse(w.zone_ai25(p,[a,dict(a,policy='rules')],'away'))
        with self.assertRaises(ValueError):w.valid24(dict(p,areas=[dict(a,policy='invalid')]))
    def test_priority(self):
        w=self.w
        self.st.images=['test']*8
        self.st.state=dict(kind='car',length=12)
        w.jobs.put({})
        self.st.run(dict(A='a',B='b',context='test'))
        self.assertEqual(self.st.state['A']['error'],'busy')
        self.assertEqual(self.st.state['B']['error'],'busy')
        w.call.assert_not_called()
    def test_pedestrian_override(self):
        w=self.w
        self.st.images=['test']*8
        self.st.ticket='test'
        self.st.state=dict(kind='car',length=12,camera=w.CAM)
        w.call.return_value={'message':{'content':json.dumps(dict(action='walk',travel='none',observation='Walking',evidence='3-5'))}}
        req=dict(mode='compare',ticket='test',focus='person',A='one',B='two',context='yard')
        self.assertTrue(self.st.request(req,'preview')['started'])
        self.assertIn('Target: person',w.call.call_args.args[1]['messages'][0]['content'])
        self.assertEqual(self.st.state['kind'],'car')
        self.assertEqual(self.st.state['target'],'person')
        self.assertEqual(self.st.request(dict(req,focus='bad'),'preview')['error'],'invalid')
