"""Direction-only Frigate events. No Ollama, images or external traffic."""
from unittest import TestCase
from unittest.mock import Mock
import test_visual22 as fixtures

class Motion(TestCase):
    ingest=fixtures.Visual.ingest
    side=fixtures.Visual.side
    main=fixtures.Visual.main
    settle=fixtures.Visual.settle

    def setUp(self):
        fixtures.Visual.setUp(self)
        w=self.w
        w.OL=None
        self.p['cameras'][0]['side']='flowLR'
        self.assertTrue(w.admin10(w.verify,dict(index=0,rev=1,port=self.p),True)['saved'])
        for name in ('call','ask','side_image22','analyse'):
            fn=Mock(side_effect=AssertionError(name))
            setattr(w,name,fn)
            self.addCleanup(fn.assert_not_called)

    def test_enter_and_replay(self):
        w=self.w
        uid=self.side(offset=2,plate=True,num='TST099')
        self.assertTrue(w.jobs.empty())
        self.main(color='unknown',kind='unknown')
        r=self.settle()
        self.assertEqual((r['portal10']['motion23'],r['dir'],r['lpr']),('flow','in','TST022'))
        self.assertEqual(r['witness'],[])
        self.assertEqual(r['portal10']['views23'][0]['id'],uid)
        self.assertEqual(w.extras86()[self.uid]['views23'], r['portal10']['views23'])
        self.side(offset=2)
        self.assertEqual(r['ver'],self.settle()['ver'])
        self.assertEqual(w.verify.db.execute('SELECT id,kind FROM app_delivery').fetchall(),[(self.uid,'entered')])
        self.assertEqual(w.verify.db.execute('SELECT count(*) FROM verified').fetchone()[0],1)

    def test_side_alone(self):
        w=self.w
        self.side()
        w.tick22(w.verify,self.t+80)
        self.assertTrue(w.jobs.empty())
        self.assertEqual(w.verify.db.execute('SELECT count(*) FROM verified').fetchone()[0],0)

    def test_two_main_tracks_no_colour_tiebreak(self):
        self.main()
        self.main(offset=1,suffix='next',num='TST023',color='red')
        self.side()
        self.assertEqual(self.settle()['portal10']['motion23'],'ambiguous')
        self.assertTrue(all(k=='detected' for k, in self.w.verify.db.execute('SELECT kind FROM app_delivery')))

    def test_two_tracks_same_camera(self):
        self.main()
        self.side()
        self.side(offset=1)
        self.assertEqual(self.settle()['portal10']['motion23'],'ambiguous')

    def test_late(self):
        self.main()
        self.side(offset=8)
        self.assertNotIn('views23',self.settle()['portal10'])

    def test_opposite(self):
        self.main()
        self.side(opposite=True)
        r=self.settle()
        self.assertEqual(r['portal10']['motion23'],'opposite')
        self.assertNotIn('views23',r['portal10'])
        self.assertEqual(self.w.route20(r),'detected')

    def test_manual(self):
        row=self.main()
        self.side()
        self.assertTrue(self.w.verify.decide(dict(id=self.uid,ver=row['ver'],action='manual',direction='out',num='TST022',apply=False))['saved'])
        r=self.settle()
        self.assertEqual(r['review']['direction'],'out')
        self.assertNotIn('views23',r['portal10'])

    def test_two_views_and_exit(self):
        w=self.w
        self.p['cameras'].append(dict(id='other',side='flowRL',label=''))
        self.assertTrue(w.admin10(w.verify,dict(index=0,rev=2,port=self.p),True)['saved'])
        self.side(opposite=True)
        t=self.t
        def event(uid,cam,pts,**kwargs):
            w.ingest(dict(type='end',after=dict(id=uid,camera=cam,label='car',frame_time=t+6,
                start_time=t,end_time=t+6,path_data=[[[x/100,y/100],t+i] for i,(x,y) in enumerate(pts)],**kwargs)))
        event(str(int(t))+'-second','other',[(26,41),(46,42),(54,42),(70,43)],has_clip=False)
        event(self.uid,w.CAM,[(56,81),(31,65),(32,50),(32,40),(31,27)],recognized_license_plate='TST022',recognized_license_plate_score=.99)
        e,s,_=w.jobs.get_nowait()
        w.verify.finish(e,s,dict(lpr='TST022',source='interval',vehicle={},reads=[]))
        w.verify.done(e['id'])
        r=self.settle()
        self.assertEqual((r['dir'],r['portal10']['grade']),('out','cross'))
        self.assertEqual({q['camera']:q['clip'] for q in r['portal10']['views23']},{'other':False,'side':True})

    def test_simulator_and_wrong_port(self):
        w=self.w
        self.assertEqual(w.simulate10(self.p)['motion23'],['flow','time','ambiguous','opposite'])
        a=dict(uid='main',rev=1,root='one',at=100,direction='in')
        b=dict(a,uid='side',root='two',cam='door',flow23=True)
        self.assertEqual(w.match23(a,[a],[b],5),('time',[]))
