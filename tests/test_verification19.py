"""Offline regression tests with synthetic vehicles and coordinates."""
import unittest
from unittest.mock import Mock
from test_workshop import generate, load_worker


class PassageTests(unittest.TestCase):
    def setUp(self):
        self.w = w = load_worker(generate(mode="gate", sync_app=True))
        w.locations = w.Places(":memory:")
        w.index = w.Index(":memory:")
        w.verify = w.Verifier(w.locations)
        self.p = dict(w.default10(w.verify), y=50, left=10, right=80, margin=4, minimum=10)
        self.car = dict(lpr="ABC123", plates={"ABC123": .99}, score=.99, dir="in",
                        ai_on=True, ai="", ocr=[], witness=[], policy=dict(w.DEFAULT_RULES))

    def test_invalid_thresholds(self):
        for changes in (dict(multi19=101),dict(single19=99),dict(adaptive19=1)):
            with self.assertRaises(ValueError):
                self.w.validate_policy(dict(self.car['policy'], **changes))

    def test_one_linked_read(self):
        s=dict(self.car,ocr=["ABC123"])
        self.assertEqual(self.w.verdict(s)['status'],'wait')
        s.update(linked19=True,score=.95)
        self.assertEqual(self.w.verdict(s)['status'],'auto')
        s['score']=.949
        self.assertEqual(self.w.verdict(s)['status'],'wait')
        s.update(score=.99,ocr=["ABC123","ABC124"])
        self.assertEqual(self.w.verdict(s)['status'],'conflict')

    def test_duplicate_lpr_and_override(self):
        w,s=self.w,self.car
        for t in (1,1,1.05):
            w.hit19(s,"ABC123",t,.99)
        self.assertEqual(w.verdict(s)['status'],'wait')
        w.hit19(s,"ABC123",2,.98)
        s['fallback']=True
        self.assertEqual(w.verdict(s)['status'],'auto')
        self.assertEqual(w.verdict(s)['levels19']['description'],'missing')
        for k in ('repeat','duplicate','motion_conflict'):
            self.assertNotEqual(w.verdict(dict(s,**{k:True}))['status'],'auto')
        s['policy']['adaptive19']=False
        self.assertEqual(w.verdict(s)['status'],'wait')

    def track(self, **data):
        pts={k:dict(enumerate(v)) for k,v in data.items()}
        return self.w.passage19(dict(paths85=pts),self.p)

    def test_crossings_and_turn(self):
        points=[(25,28),(29,44),(33,49),(39,62),(61,75)]
        self.assertEqual(self.track(path=points)['path19'],'ABCD')
        self.assertEqual(self.track(path=points[::-1])['direction'],'out')
        self.assertTrue(self.track(path=points,plate=points[::-1])['conflict19'])
        self.assertTrue(self.track(path=points+points[::-1])['conflict19'])
        self.assertIsNone(self.track(car=[(25,41),(25,49),(25,33)]))
        self.assertIsNone(self.track(car=[(25,80),(50,80),(75,80)]))

    def test_plate_must_belong_to_vehicle(self):
        w=self.w
        s={}
        for box in ([120,20,160,50],[55,60,85,80]):
            w.frame19(s,dict(box=[30,20,100,90],current_attributes=[
                dict(label="license_plate",box=box)]),1,200,100)
            if box[0]==120:self.assertFalse(s)
        self.assertEqual(s['plateBoxes19'][1],box)

    def test_saved_replay(self):
        w=self.w
        w.call=Mock(side_effect=RuntimeError())
        w.analyse=Mock()
        s=dict(self.car,id='1000000000-demo',camera=w.CAM,time='00:00',first=dict(dir='in',status='wait'),
               review=dict(direction='out'))
        r=w.check19(s,self.p,w.DEFAULT_RULES)
        self.assertEqual((r['mode'],r['dir'],r['manual']),('saved','in','out'))
        self.assertEqual(w.effective19(s),'out')
        w.analyse.assert_not_called()

    def test_video_replay_no_write(self):
        w=self.w
        w.OL='mock'
        uid='1000000000-demo'
        w.call=Mock(return_value=dict(models=[dict(name=w.MODEL)],id=uid,label='car',camera=w.CAM,
            data=dict(path_data=[[[.3,y],i] for i,y in enumerate([.25,.4,.47,.54,.66])])))
        w.images=Mock(return_value=([(0,'img'),(1,'img')],[(0,1,'img',None)],'clip'))
        w.preserve=Mock()
        w.capture86=Mock()
        w.ask=Mock(return_value=dict(motion='unknown',plate='ABC123'))
        s=dict(self.car,id=uid,camera=w.CAM,time='00:00',ts=0,end=5,first=dict(dir='out',status='wait'))
        r=w.check19(s,self.p,w.DEFAULT_RULES)
        self.assertEqual((r['mode'],r['dir'],r['reads']),('clip','in',['ABC123']))
        w.preserve.assert_not_called()
        w.capture86.assert_not_called()

    def test_partial_ordered_motion_stays_provisional(self):
        points=[(28,48),(32,53),(41,60),(53,65),(66,69)]
        g=self.track(path=points)
        self.assertEqual((g['direction'],g['grade']),('in','late'))
        self.assertTrue(g['edge19'])
        self.p['strict']=True
        self.assertIsNone(self.track(path=points))
        self.p.update(strict=False,left=60)
        self.assertIsNone(self.track(path=points))

    def test_description_failure_does_not_discard_ocr(self):
        w=self.w
        w.OL='mock'
        w.call=Mock(return_value=dict(models=[dict(name=w.MODEL)]))
        w.images=Mock(return_value=([(0,'img'),(1,'img')],[(0,1,'img',None)],'clip'))
        w.ask=Mock(side_effect=[ValueError(),ValueError(),dict(plate='ABC123')])
        event=dict(id='1000000000-demo',start_time=1,end_time=3,camera=w.CAM)
        st=dict(dims19=[100,100],dry19=True,seq=[],media={})
        self.assertEqual(w.analyse(event,st,True)['reads'],['ABC123'])
        self.assertEqual(st['media']['description19'],'unavailable')
        self.assertEqual(len(w.ask.call_args_list[0].args[1]),2)

    def test_short_description_retry(self):
        w=self.w
        w.ask=Mock(side_effect=[ValueError(),dict(beskrivning="Compact van")])
        r=w.retry19("long",["img"]*5,["motion","beskrivning"])
        self.assertEqual(len(w.ask.call_args.args[1]),3)
        self.assertEqual(r,dict(motion="unknown",beskrivning="Compact van"))

    def test_unknown_plate_is_a_completed_replay(self):
        w=self.w
        w.OL='mock'
        w.call=Mock(return_value=dict(models=[dict(name=w.MODEL)]))
        w.images=Mock(return_value=([(0,'img'),(1,'img')],[(0,1,'img',None)],'clip'))
        w.ask=Mock(side_effect=[ValueError(),ValueError(),dict(plate='unknown')])
        event=dict(id='1000000000-demo',start_time=1,end_time=3,camera=w.CAM)
        st=dict(dims19=[100,100],dry19=True,seq=[],media={})
        self.assertEqual(w.analyse(event,st,True)['reads'],[])
        self.assertTrue(st['media']['ocr'][0]['answered19'])
