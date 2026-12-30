"""Chronological sampling without writing preview events to the monitor."""
from unittest import TestCase
from unittest.mock import Mock
import json
import time
from test_workshop import load_worker,generate

class History(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate'))
        w.OL='http://vision'
        w.MODEL='test'
        w.locations=w.Places(':memory:')
        self.addCleanup(w.locations.db.close)
        w.watch24=w.Watch24(w.locations)
        w.verify=w.Verifier(w.locations)
        self.st=w.studio25
        self.st.launch=lambda fn,a:fn(a)
        self.st.expire=lambda key:None
        e=dict(camera=w.CAM,label='car',id='1730000000.4-random',has_clip=True,start_time=1730000000.4,end_time=1730000115.5)
        w.call=Mock(return_value=e)
        w.frames25=Mock(side_effect=lambda cam,t,span,n:[str(t)+'-'+str(i) for i in range(n)])
        self.req=dict(mode='prepare',uid=e['id'],camera=w.CAM,offset=1,length=90,frames=8,history=True)
    def run_study(self):
        st=self.st
        token=st.request(self.req,'preview')['ticket']
        data=st.request(dict(mode='status',ticket=token),'read')
        self.assertEqual(len(data['windows']),3)
        st.request(dict(mode='compare',ticket=token,A='first',B='second',context='yard'),'preview')
        return st.request(dict(mode='status',ticket=token),'read')
    def test_bounds_and_same_frames(self):
        w=self.w
        w.compare25=Mock(return_value=dict(travel='none',action='stop',seconds=1))
        d=self.run_study()
        self.assertEqual([x['start'] for x in d['windows']],[1,40,79])
        self.assertEqual(d['frames'],24)
        self.assertEqual(w.compare25.call_count,6)
        for i in range(3):
            a,b=[w.compare25.call_args_list[j].args[0] for j in (i,i+3)]
            self.assertEqual(a,b)
            self.assertEqual(a,self.st.request(dict(mode='images',ticket=self.st.ticket,index=i),'read')['images'])
        self.assertTrue(d['A']['gap'])
        self.assertEqual(d['A']['travel'],'unclear')
        self.assertEqual(d['A']['pattern'],'paused')
        self.assertEqual(w.watch24.request({},'read')['total'],0)
        self.assertFalse(w.jobs.unfinished_tasks)
    def test_short_clip(self):
        w=self.w
        self.req['length']=22
        w.compare25=Mock(side_effect=[dict(travel=t,action=k,seconds=1) for t,k in [('none','stop'),('in','pass'),('none','stop')]]*2)
        d=self.run_study()
        w.frames25.assert_called_once_with(w.CAM,1730000002,22,24)
        self.assertFalse(d['A']['gap'])
        self.assertEqual(d['A']['pattern'],'afterStop')
        self.assertEqual(d['A']['travel'],'in')
        self.assertEqual(len(set(sum(self.st.images,[]))),24)
    def test_skip_missing_and_priority(self):
        w=self.w
        w.frames25.side_effect=[['a']*8,ValueError(),['c']*8]
        w.compare25=Mock()
        w.jobs.put({})
        d=self.run_study()
        self.assertEqual([p['error'] for p in d['A']['parts']],['busy','noMedia','busy'])
        self.assertEqual(d['A']['valid'],0)
        self.assertEqual(d['A']['travel'],'unclear')
        w.compare25.assert_not_called()
    def test_refuse_invalid_span(self):
        for bad in [dict(history=1),dict(length=5),dict(length=91),dict(frames=11)]:
            self.assertEqual(self.st.request(dict(self.req,**bad),'preview')['error'],'invalid')
        self.w.call.assert_not_called()
    def test_conflict_and_no_gap_dwell(self):
        w=self.w
        a,b,c=w.plan26(0,90)
        parts=[dict(x,travel=t,action='walk') for x,t in zip((a,b,c),('in','none','out'))]
        self.assertEqual(w.reduce26(parts)['pattern'],'mixed')
        self.assertEqual(w.reduce26(parts)['travel'],'unclear')
        row=dict(duration=90,kind='person',risk='normal',presence='away',visits=1)
        self.assertEqual(w.grade26(w.default24(),row,dict(parts=parts,pattern='mixed')),(2,'history'))
        self.assertEqual(w.grade26(w.default24(),row,dict(parts=parts,pattern='unclear')),(1,'activity'))
    def test_rolling_track(self):
        w=self.w
        watch=w.watch24
        watch.cfg=dict(w.default24(),enabled=True,ai=True,interval=20,weekend=True,areas=[dict(camera=w.CAM,zone='cars',risk='normal')])
        w.scheduled24=lambda *args:True
        now=int(time.time())-80
        uid=str(now)+'-test'
        w.vision24=lambda r,p:('analysed','near_cars',8)
        for sec in (0,10,31,53,75):
            t=now+sec
            watch.observe(dict(type='update',after=dict(id=uid,frame_time=t,current_zones=['cars'],camera=w.CAM,label='person')),t)
            watch.step()
        r=watch.read(uid)
        self.assertEqual([x['end']-now for x in r['history26']],[31,53,75])
        self.assertEqual(r['summary26']['pattern'],'repeatNear')
        self.assertGreaterEqual(r['level'],2)
        self.assertEqual(w.Watch24(w.locations).read(uid)['history26'],r['history26'])
        self.assertNotIn('observation',json.dumps(r))
        self.assertEqual(watch.request({},'read')['total'],1)
        w.remember26(r,dict(r,last=now+200),watch.cfg,'missing','unclear',0)
        self.assertEqual(len(r['history26']),1)
