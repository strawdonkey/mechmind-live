"""Time, camera and identity boundaries. No network or AI needed."""
from unittest.mock import patch
from unittest import TestCase
from urllib.error import HTTPError
import time
from test_workshop import load_worker,generate

class MediaTests(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        w.verify=w.Verifier(w.locations)
        self.addCleanup(w.index.db.close)
        self.addCleanup(w.locations.db.close)
        t=self.t=time.time()-60
        self.uid=str(int(t))+'-demo'
        self.ev=dict(camera=w.CAM,label='car',id=self.uid,start_time=t,end_time=t+12)
        self.path=[[[.24,.22],t],[[.33,.60],t+2],[[.35,.64],t+3],[[.43,.85],t+4],[[.61,.95],t+5]]

    def test_incomplete_diagonal_is_review_only(self):
        w=self.w
        p=dict(w.default10(w.verify),late=True,strict=False,y=43,margin=4,left=10,right=70)
        st={}
        w.track85(st,dict(path_data=self.path[1:]),self.t,self.t+12,p)
        g=w.assess10(st,p)
        self.assertEqual((g['grade'],g['direction'],g['continued']),('late','in',True))
        with patch.dict(w.SETTINGS,motion_in='right_to_left'):
            self.assertIsNone(w.assess10(st,p))
            opposite={}
            w.track85(opposite,dict(path_data=[[[1-x,y],ts] for (x,y),ts in self.path[1:]]),self.t,self.t+12,p)
            self.assertEqual(w.assess10(opposite,dict(p,right=95))['grade'],'late')
        self.assertIsNone(w.assess10(st,p,'shop'))
        self.assertIsNone(w.assess10(st,dict(p,strict=True)))
        self.assertIsNone(w.assess10(st,dict(p,late=False)))
        self.assertIsNone(w.assess10(st,dict(p,left=50)))

    def test_delayed_diagonal_one_job(self):
        w=self.w
        self.audit()
        with patch.object(w,'call',return_value=dict(self.ev,data=dict(path_data=self.path[1:]))):
            self.assertTrue(w.recover11(self.uid)['queued'])
            self.assertIn('error',w.recover11(self.uid))
        _,state,_=w.jobs.get_nowait()
        self.assertEqual(state['proof85']['grade'],'late')
        self.assertTrue(state['proof85']['diagonal11'])
        self.assertTrue(w.jobs.empty())

    def test_origins(self):
        w=self.w
        s=dict(lpr='TST002',ocr=['TST002']*3,ai='TST002',vehicle=dict(description='van'))
        row=dict(num='TST002',desc='van',manual=True,original='TST002')
        self.assertEqual(w.provenance11(row,s),dict(number='frigate',description='ollama',reads=3,confirmed=True,recovered=False))
        row['num']='TST003'
        s['note86']='corrected'
        row['desc']='corrected'
        self.assertEqual(w.provenance11(row,s)['number'],'manual')
        self.assertEqual(w.provenance11(row,s)['description'],'edited')
        self.assertEqual(w.provenance11(dict(num='',desc=''))['number'],'none')
        self.assertEqual(w.provenance11(dict(num='TST001',status='aiOffer'))['number'],'ollama')

    def test_probe_schedule_persists(self):
        w=self.w
        w.schedule11(self.uid,self.t,self.t+12,w.CAM,self.t+4)
        with patch.object(w.time,'time') as now, patch.object(w,'retrieve11',side_effect=[('missing',None),('interval',None),('missing',None)]):
            for d in (15,45,120):
                now.return_value=self.t+12+d-1
                self.assertFalse(w.due11(None))
                now.return_value+=1
                self.assertTrue(w.due11(None))
            self.assertFalse(w.due11(None))
        summary=w.summary11(self.uid,{})
        self.assertEqual(summary['state'],'previous')
        self.assertEqual([x[0] for x in summary['checks']],['15','45','120'])
        w.remember11(self.uid,'play','error',self.t+140)
        self.assertEqual(w.summary11(self.uid,{})['state'],'error')

    def test_recover_by_camera_time(self):
        w=self.w
        def fake(url,raw=False):
            if '/events/' in url:raise HTTPError(url,404,'',None,None)
            self.assertIn('/'+w.CAM+'/',url)
            return b'video'
        with patch.object(w,'call',side_effect=fake),patch.object(w,'video',return_value='bytes'):
            self.assertEqual(w.retrieve11(self.ev,w.CAM,True),('interval','bytes'))
            self.assertEqual(w.retrieve11(self.ev,'../bad',True),('error',None))

    def test_timeline_slices_only_overlapping_segments(self):
        w=self.w
        with patch.object(w,'call',return_value=[dict(start_time=self.t-6,end_time=self.t-1),dict(camera='other',start_time=self.t,end_time=self.t+8)]):
            self.assertIsNone(w.segment11(self.ev,w.CAM))
        with patch.object(w,'call',return_value=[dict(start_time=self.t+5,end_time=self.t+10)]):
            self.assertEqual(w.segment11(self.ev,w.CAM)[0],int(self.t+5))

    def audit(self):
        w=self.w
        w.audit_skip(self.ev,dict(reason85='insideMove',samples={self.t+i:([i*140,5,220+i*140,150],None) for i in range(4)}))

    def test_complete_track_and_duplicate(self):
        w=self.w
        self.audit()
        with patch.object(w,'call',return_value=dict(self.ev,start_time=self.t-5,data=dict(path_data=self.path))):
            self.assertTrue(w.recover11(self.uid)['queued'])
            self.assertIn('error',w.recover11(self.uid))
        e,st,_=w.jobs.get_nowait()
        self.assertEqual(w.route(st['seq']),'in')
        self.assertTrue(st['proof85']['continued'])
        self.assertTrue(w.jobs.empty())

    def test_inside_only_and_explicit_recovery(self):
        w=self.w
        self.audit()
        with patch.object(w,'call',return_value=dict(self.ev,data=dict(path_data=[[[x,.77],t] for (x,y),t in self.path[1:]]))):
            self.assertIn('error',w.recover11(self.uid))
            self.assertTrue(w.jobs.empty())
            self.assertIn('error',w.recover11(self.uid,True,42))
            self.assertTrue(w.recover11(self.uid,True,0)['queued'])
        e,st,_=w.jobs.get_nowait()
        result=w.analyse(e,st,False)
        s=w.verify.finish(e,st,result)
        w.index.add(result,False)
        self.assertEqual(s['dir'],'in')
        self.assertEqual(w.verify.db.execute('SELECT COUNT(*) FROM app_delivery').fetchone()[0],0)
        self.assertEqual(w.locations.report()['active'],[])
        row=w.index.search()['rows'][0]
        self.assertTrue(row['authors11']['recovered'])
        self.assertNotIn('_proof11',row)
        self.assertEqual(w.summary11(self.uid,{})['state'],'unknown')
