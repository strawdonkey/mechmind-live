"""Four-zone decisions and the local MQTT boundary. No external traffic."""
from unittest import TestCase
import time
from test_workshop import load_worker,generate
from test_delivery12 import Sink

class Zones(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.p=dict(w.default10(w.verify),left=10,right=90,y=50,margin=4,minimum=10)
        self.num='TST042'
        self.s=dict(policy=w.DEFAULT_RULES,plates={self.num:.995},lpr=self.num,score=.995,
                    dir='in',ai_on=True,ai='',witness=[],ocr=[],motion_proof=True)
        self.c=Sink()
        w.relay_ping.update(at=time.time(),pong=time.time())

    def points(self,pts):
        return dict(enumerate(pts))

    def test_quadrants(self):
        w=self.w
        for a,b in [(25,25),(25,65),(65,25),(65,65)]:
            pts=[(a,20),(a,39),(a,47),(b,56),(b,78)]
            for track,d in [(pts,'in'),(pts[::-1],'out')]:
                g=w.passage19(dict(paths85=dict(path=self.points(track))),self.p)
                self.assertEqual(g['direction'],d)
                self.assertTrue(g['indoor20'])
                self.assertFalse(g['conflict19'])
        for y in [20,80]:
            for xs in ([20,40,65,75],[75,60,35,20]):
                self.assertIsNone(w.passage19(dict(paths85=dict(path=self.points([(x,y) for x in xs]))),self.p))
        self.assertEqual(w.zones20(self.points([(65,20),(30,28),(30,48),(31,65),(32,76)]),self.p),('213',True))

    def test_receding_outdoor_track_is_not_an_exit(self):
        w=self.w
        state=dict(paths85=dict(path=self.points([(30,48),(30,40),(35,30),(38,20)])))
        self.assertIsNone(w.passage19(state,self.p))
        self.assertEqual(state['reason85'],'gateOutside')
        self.assertNotIn('proof85',state)
        uid='1000000000-demo'
        s=dict(self.s,id=uid,camera=w.CAM,time='00:00',ts=0,end=5,first=dict(dir='out',status='wait'))
        w.call=lambda url:dict(id=uid,label='car',camera=w.CAM,data=dict(
            path_data=[[[.3,y],i] for i,y in enumerate([.48,.40,.30,.20])]))
        row=w.check19(s,self.p,w.DEFAULT_RULES)
        self.assertEqual((row['dir'],row['candidate'],row['inside']),('outside','',False))

    def test_threshold_motion(self):
        for pts in [[(12,30),(16,44),(15,52)],[(15,59)],[(15,59),(16,60)],[(15,59),(15,51),(19,61)]]:
            self.assertFalse(self.w.zones20(self.points(pts),self.p)[1])
        for x in (20,70):
            self.assertTrue(self.w.zones20(self.points([(x,61),(x,72)]),self.p)[1])

    def plan(self,inside=True,grade='cross',**kw):
        g=dict(zones20='13',grade=grade,indoor20=inside)
        s=dict(self.s,portal10=g,**kw)
        s.update(self.w.verdict(s))
        return self.w.route20(s),s

    def test_plate_and_direction(self):
        other='TST012'
        kind,s=self.plan(ocr=[other])
        self.assertEqual(kind,'entered')
        self.assertTrue(s['weak20'])
        self.assertEqual(s['levels19']['direction'],'ok')
        self.assertEqual(s['levels19']['plate'],'wait')
        self.assertEqual(self.plan(ocr=[other,other])[0],'')
        self.assertEqual(self.plan(inside=False)[0],'')
        for change in (dict(motion_conflict=True),dict(repeat=True),dict(grade='late')):
            self.assertEqual(self.plan(**change)[0],'detected')
            self.assertEqual(self.plan(inside=False,**change)[0],'')
        for change in (dict(score=.4),dict(duplicate=True),dict(unreadable=True),
                       dict(policy=dict(self.s['policy'],manual=True))):
            self.assertEqual(self.plan(grade='late',**change)[0],'')

    def test_seen_corrected_once(self):
        w=self.w
        t=time.time()-60
        uid=str(int(t))+'-test'
        item=dict(camera=w.CAM,label='car',id=uid,start_time=t,end_time=t+6)
        g=dict(zones20='34',indoor20=True,grade='late',port='Demo',direction='in',pair=False,at=t+2)
        st=dict(seq=[w.OUTSIDE,w.INSIDE],proof85=g,best=self.num,scores={self.num:.995},moved=t+2)
        r=w.verify.finish(item,st,dict(lpr=self.num,reads=[],vehicle={}))
        def send(kind):
            before=len(self.c.messages)
            w.relay_tick(self.c)
            self.assertEqual(len(self.c.messages),before+1)
            packet=self.c.messages[-1]
            self.assertEqual(packet['event']['kind'],kind)
            w.relay_ack(dict(token=packet['token'],code=200))
            return packet['event']
        a=send('detected')
        self.assertTrue(w.verify.decide(dict(id=uid,ver=r['ver'],action='manual',direction='in',num=self.num,apply=False))['saved'])
        b=send('entered')
        self.assertEqual((a['id'],a['occurredAt']),(b['id'],b['occurredAt']))
        w.relay_tick(self.c)
        self.assertEqual(len(self.c.messages),2)
        self.assertEqual(w.verify.db.execute("SELECT COUNT(*) FROM app_delivery").fetchone()[0],1)
