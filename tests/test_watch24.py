"""Offline monitoring exercises. No network, camera, or real notifications."""
import json
import time
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import Mock,patch
from test_workshop import load_worker,generate

class Watch(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate'))
        w.OL='http://vision'
        w.MODEL='test'
        w.locations=w.Places(':memory:')
        self.addCleanup(w.locations.db.close)
        self.watch=w.watch24=w.Watch24(w.locations)
        self.now=int(time.time())-55
        self.p=dict(w.default24(),enabled=True,ai=True,staff=True,areas=[
            dict(camera='test',zone='yard',risk='normal'),dict(camera='test',zone='door',risk='critical')])
        self.clock=patch.object(w,'scheduled24',return_value=True)
        self.real=w.scheduled24
        self.clock.start()
        self.addCleanup(self.clock.stop)

    def enable(self,**kw):
        cfg=dict(self.p,**kw)
        data=self.watch.request(dict(mode='config',fields=cfg,rev=self.watch.rev),'save')
        self.assertTrue(data.get('saved'),data)
        return cfg

    def event(self,sec=0,zone='yard',tag='demo',typ='update',kind='person',**fields):
        t=self.now+sec
        uid=str(self.now)+'-'+tag
        item=dict(id=uid,frame_time=t,current_zones=[zone],camera='test',label=kind,**fields)
        self.watch.observe(dict(type=typ,after=item),t)
        return self.watch.read(uid)

    def test_schedule(self):
        for t,day,target in [('17:59',0,False),('18:00',0,True),('06:59',1,True),('07:00',1,False),
                             ('12:00',5,True),('10:00',6,True)]:
            self.assertEqual(self.real(self.p,t,day),target)
        self.assertFalse(self.real(dict(self.p,weekend=False),'14:00',5))

    def test_preview_isolated(self):
        w=self.w
        w.call=Mock(side_effect=RuntimeError())
        data=self.watch.request(dict(fields=self.p),'preview')
        self.assertEqual([x['level'] for x in data['rows']],[0,1,1,2,3,3,2,3])
        self.assertIsNone(self.event())
        self.assertEqual(self.watch.request({},'read')['total'],0)
        self.assertFalse(self.watch.cfg['enabled'])
        w.call.assert_not_called()
        self.assertTrue(w.jobs.empty())

    def test_scope_and_validation(self):
        for invalid in [dict(areas=[]),dict(frames=900),dict(start='25:00'),dict(hours=0),
                        dict(areas=[self.p['areas'][0]]*2),dict(notify=True),dict(prompt='\n')]:
            data=self.watch.request(dict(fields=dict(self.p,**invalid),mode='config',rev=0),'save')
            self.assertEqual(data,dict(error='invalid'))
        self.enable()
        self.assertIsNone(self.event(zone='outside'))
        self.assertIsNone(self.event(kind='cat'))
        self.assertIsNone(self.event(false_positive=True))
        self.w.scheduled24.return_value=False
        self.assertIsNone(self.event())

    def test_presence_expires(self):
        self.enable()
        self.watch.signal(dict(rev=1,state='present',at=self.now),self.now)
        self.event()
        self.assertEqual(self.event(27)['level'],1)
        self.assertEqual(self.event(75)['level'],2)
        self.assertEqual(self.event(80,zone='door')['level'],3)
        self.watch.signal(dict(rev=1,state='present',at=self.now+81),self.now+81)
        self.assertEqual(self.event(82,zone='door')['level'],3)
        self.assertEqual(self.watch.request({},'read')['total'],1)

    def test_one_track_and_feedback(self):
        self.enable(ai=False)
        self.event()
        r=self.event(5,zone='door',typ='end')
        self.assertEqual(r['trail'],['yard','door'])
        self.event(6,typ='end')
        a=dict(mode='review',mark='wrong',rev=1,id=r['id'],version=r['version'])
        self.assertEqual(self.watch.request(a,'save')['wrong'],1)
        self.assertEqual(self.watch.request(a,'save'),dict(error='stale'))
        again=self.w.Watch24(self.w.locations)
        self.assertEqual(again.request({},'read')['wrong'],1)
        self.assertFalse(again.todo)
        again.prune(self.now+73*3600)
        self.assertEqual(again.request({},'read')['total'],0)

    def test_repeat_and_short_turn(self):
        self.enable()
        self.event(kind='car')
        self.assertEqual(self.event(12,typ='end',kind='car')['level'],0)
        self.event(14,kind='car',tag='two')
        self.assertEqual(self.event(15,tag='three',kind='car')['reason'],'repeated')
        self.assertFalse(self.watch.todo)

    def test_priority_and_closure(self):
        self.enable()
        self.event()
        r=self.event(11)
        self.w.vision24=Mock(return_value=('analysed','touch_door',8))
        self.w.jobs.put(1)
        self.watch.step()
        self.w.vision24.assert_not_called()
        self.w.jobs.get();self.w.jobs.task_done()
        self.watch.step()
        self.assertEqual(self.watch.read(r['id'])['level'],3)
        self.event(20)
        self.assertFalse(self.watch.todo)
        self.event(42)
        self.assertTrue(self.watch.todo)
        self.enable(enabled=False)
        self.assertFalse(self.watch.todo)

    def test_vision_order_and_scope(self):
        self.enable()
        self.event()
        r=self.event(15)
        w=self.w
        v=Mock()
        v.get.return_value=31
        v.grab.return_value=True
        v.retrieve.side_effect=[(True,str(i)) for i in range(8)]
        w.cv2.VideoCapture=Mock(return_value=v)
        w.cv2.CAP_PROP_FRAME_COUNT=7
        w.encode=lambda frame,width:frame
        w.call=Mock(side_effect=[b'sample',dict(message=dict(content='{"action":"walk"}'))])
        self.watch.step()
        row=self.watch.read(r['id'])
        self.assertEqual((row['ai'],row['action'],row['images']),('analysed','walk',8))
        req=w.call.call_args.args[1]
        self.assertEqual(req['messages'][0]['images'],list(map(str,range(8))))
        self.assertNotIn('presence',str(req))
        self.assertNotIn('device_tracker',str(req))
        self.assertNotIn('images',str(row.get('trail')))
        self.assertEqual(w.call.call_args_list[0].args[0],w.FR+f"/test/start/{self.now+3}/end/{self.now+15}/clip.mp4")
        self.assertEqual(w.call.call_args_list[1].args[0],w.OL+'/chat')

    def test_missing_video_keeps_grade(self):
        self.enable()
        self.event(zone='door')
        r=self.event(11,zone='door')
        self.w.call=Mock(side_effect=TimeoutError())
        self.watch.step()
        self.assertEqual(self.watch.read(r['id'])['ai'],'missing')
        self.assertEqual(self.watch.read(r['id'])['level'],3)

    def test_mqtt(self):
        w=self.w
        a=dict(nonce='f'*24,action='preview',example=dict(diagnostic='watch24',fields=self.p))
        if hasattr(w,'cfg'):a.update(revision=w.cfg['revision'])
        msg=SimpleNamespace(payload=json.dumps(a).encode(),retain=False)
        task=w.rules_message(msg)
        c=Mock()
        task['_ready']=0
        w.transmit(c,task)
        c.publish.assert_called_once()
        topic,data,q,retain=c.publish.call_args.args
        self.assertTrue(topic.endswith('/media/reply/'+a['nonce']))
        self.assertFalse(retain)
        self.assertEqual(len(json.loads(json.loads(data)[2])['rows']),8)
        msg.retain=True
        self.assertIsNone(w.rules_message(msg))
