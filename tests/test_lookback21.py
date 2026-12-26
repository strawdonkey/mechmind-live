"""Synthetic gate tracks. Never connect to live brokers, cameras or models."""
import time
from unittest import TestCase
from unittest.mock import Mock
from test_workshop import load_worker,generate

class Lookback(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.t=time.time()-60
        self.uid=str(int(self.t))+'-main'
        self.p=dict(w.default10(w.verify),left=8,right=79,y=45,margin=4,minimum=10,
                    cameras=[dict(id='side',side='sideLR',label='')])
        self.assertTrue(w.admin10(w.verify,dict(index=0,rev=0,port=self.p),True)['saved'])
        self.pts=[(29,51),(30,55),(36,68),(47,81),(64,91)]
        self.num='TST021'

    def proof(self,pts=None,**changes):
        path={self.t+i:pt for i,pt in enumerate(pts or self.pts)}
        return self.w.passage19(dict(paths85=dict(path=path)),dict(self.p,**changes))

    def test_late(self):
        g=self.proof()
        self.assertEqual((g['look21'],g['grade'],g['zones20']),('pending','late','34'))
        self.assertIsNone(self.proof(strict=True))
        self.assertIsNone(self.proof(late=False))
        self.assertIsNone(self.proof([(12,54),(27,54),(55,54),(60,54)]))
        self.assertIsNone(self.proof([(12,71),(27,75),(55,81),(60,94)]))
        self.assertIsNone(self.proof([(12,21),(27,22),(55,31),(60,38)]))
        self.assertEqual(self.proof([(29,21),(29,36)]+self.pts)['grade'],'cross')

    def test_uncertain_ai_cannot_certify(self):
        w=self.w
        w.prior_frames21=Mock(return_value=['img']*6)
        for response,decision in [(('no','entered','1','5'),'uncertain'),(('yes','entered','4','2'),'uncertain'),
                                  (('yes','entered','1','5'),'entry'),(('yes','internal','0','0'),'internal')]:
            w.ask=Mock(return_value=dict(zip(['same','movement','first','last'],response)))
            g=self.proof()
            w.look21({},dict(proof85=g))
            self.assertEqual((g['look21'],g['grade']),(decision,'late'))
        w.prior_frames21.side_effect=TimeoutError()
        g=self.proof()
        w.look21({},dict(proof85=g))
        self.assertEqual(g['look21'],'missing')

    def test_side_direction(self):
        w=self.w
        path=list(enumerate([(.3,.4),(.42,.4),(.52,.4),(.72,.42)]))
        self.assertEqual(w.crossing_side21(path,'sideLR',10)[0],'in')
        self.assertEqual(w.crossing_side21(path,'sideRL',10)[0],'out')
        self.assertIsNone(w.crossing_side21(path[:3],'sideLR',10))
        self.assertIsNone(w.crossing_side21(path+[(4,(.25,.4))],'sideLR',10))

    def event(self,side=False,plate=None,dt=0,opposite=False,tag='side'):
        w=self.w
        pts=self.pts if not side else [(26,41),(46,42),(54,42),(70,43)]
        if opposite:pts=pts[::-1]
        t=self.t+dt
        item=dict(camera='side' if side else w.CAM,id=str(int(t))+'-'+tag if side else self.uid,
                  start_time=t,end_time=t+6,frame_time=t+6,label='car',
                  recognized_license_plate=plate or self.num,recognized_license_plate_score=.99,
                  path_data=[[[x/100,y/100],t+i] for i,(x,y) in enumerate(pts)])
        w.ingest(dict(after=item,type='end'))

    def finish(self):
        w=self.w
        self.event()
        e,s,_=w.jobs.get_nowait()
        row=w.verify.finish(e,s,w.analyse(e,s,False))
        w.verify.done(e['id'])
        return row

    def test_delayed_match_one_id(self):
        w=self.w
        first=self.finish()
        self.assertEqual((first['dir'],w.route20(first)),('unknown','detected'))
        self.event(True,dt=2)
        r=w.verify.read(self.uid)
        self.assertEqual((r['dir'],r['portal10']['side21'],w.route20(r)),('in','match','entered'))
        self.event(True,dt=2)
        self.assertEqual(w.verify.db.execute('SELECT id FROM verified').fetchall(),[(self.uid,)])
        self.assertTrue(w.jobs.empty())

    def test_prior_witness(self):
        self.event(True,dt=-3)
        self.assertEqual(self.finish()['portal10']['grade'],'pair')

    def test_wrong_plate_time_and_reversal(self):
        self.event(True,dt=-20)
        self.event(True,plate='TST022')
        self.event(True,opposite=True,dt=-2)
        r=self.finish()
        self.assertEqual((r['portal10']['grade'],r['portal10']['side21']),('late','conflict'))
        self.assertNotEqual(self.w.route20(r),'entered')

    def test_independent_replay(self):
        w=self.w
        w.OL='mock'
        w.prior_frames21=Mock(return_value=['img']*6)
        w.ask=Mock(return_value=dict(same='yes',movement='entered',first='1',last='6',motion='unknown',plate='unknown'))
        w.call=Mock(return_value=dict(models=[dict(name=w.MODEL)],id=self.uid,label='car',camera=w.CAM,
              data=dict(path_data=[[[x/100,y/100],self.t+i] for i,(x,y) in enumerate(self.pts)])))
        w.images=Mock(return_value=([(0,'img'),(1,'img')],[(0,1,'img',None)],'interval'))
        row=dict(policy=w.DEFAULT_RULES,plates={self.num:.99},lpr=self.num,score=.99,dir='in',ai_on=True,
                 witness=[],ocr=[],ai='',id=self.uid,camera=w.CAM,time='00:00',ts=self.t,end=self.t+5,
                 first=dict(dir='unknown',status='wait'),review=dict(direction='out'))
        n=w.verify.db.total_changes
        out=w.check19(row,self.p,w.DEFAULT_RULES)
        self.assertEqual((out['dir'],out['manual'],out['look21'],out['candidate']),('in','out','entry','detected'))
        self.assertEqual(w.verify.db.total_changes,n)
