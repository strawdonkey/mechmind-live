"""Simulated paired Frigate events and local AI, no real plates or devices."""
import time
from unittest import TestCase
from unittest.mock import Mock
from test_workshop import load_worker,generate

class Visual(TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.t=time.time()-60
        self.uid=str(int(self.t))+'-main'
        w.OL='mock'
        self.p=dict(w.default10(w.verify),left=8,right=79,y=45,margin=4,minimum=10,seconds22=5,
                    cameras=[dict(id='side',side='visualLR',label='')])
        self.assertTrue(w.admin10(w.verify,dict(index=0,rev=0,port=self.p),True)['saved'])
        w.side_image22=Mock(return_value=('white','van'))

    def ingest(self,side=False,offset=0,suffix='main',num='TST022',opposite=False,plate=False):
        w=self.w
        t=self.t+offset
        uid=str(int(t))+'-'+suffix
        pts=[(26,41),(46,42),(54,42),(70,43)] if side else [(29,51),(30,55),(36,68),(47,81),(64,91)]
        if opposite:pts=pts[::-1]
        item=dict(camera='side' if side else w.CAM,id=uid,
                  start_time=t,end_time=t+6,frame_time=t+6,label='car',
                  path_data=[[[x/100,y/100],t+i] for i,(x,y) in enumerate(pts)])
        if not side or plate:item.update(recognized_license_plate=num,recognized_license_plate_score=.99)
        w.ingest(dict(after=item,type='end'))
        return uid

    def main(self,color='white',kind='van',**kwargs):
        w=self.w
        uid=self.ingest(**kwargs)
        e,s,_=w.jobs.get_nowait()
        result=dict(lpr=kwargs.get('num','TST022'),source='interval',vehicle=dict(typ=kind,farg=color),reads=[])
        row=w.verify.finish(e,s,result)
        w.verify.done(uid)
        self.assertEqual(w.route20(row),'detected')
        return row

    def side(self,**kwargs):
        return self.ingest(True,suffix='side',**kwargs)

    def settle(self):
        w=self.w
        for i in range(5):w.tick22(w.verify,time.time()+5+i)
        return w.verify.read(self.uid)

    def test_reverse_arrival(self):
        self.side()
        self.w.tick22(self.w.verify,time.time()+4)
        self.w.side_image22.assert_not_called()
        self.main()
        row=self.settle()
        self.assertEqual((row['dir'],row['portal10']['grade']),('in','visual'))
        self.assertEqual(row['levels19']['direction'],'ok')
        self.assertEqual(row['levels19']['plate'],'wait')
        self.assertEqual(row['witness'],[])
        self.assertEqual(self.w.route20(row),'entered')
        self.w.side_image22.assert_called_once()
        self.assertTrue(self.w.jobs.empty())
        self.assertEqual(self.w.verify.db.execute('SELECT id,kind FROM app_delivery').fetchall(),[(self.uid,'entered')])
        self.assertEqual(self.w.verify.db.execute('SELECT count(*) FROM verified').fetchone()[0],1)

    def test_later_side_and_mqtt_retransmission(self):
        self.main()
        self.side(offset=2)
        before=self.settle()
        self.side(offset=2)
        after=self.settle()
        self.assertEqual(after['portal10']['visual22'],'visual')
        self.assertEqual(after['ver'],before['ver'])
        self.w.side_image22.assert_called_once()

    def test_competing_primaries(self):
        self.main()
        self.main(offset=1,suffix='next',num='TST023')
        self.side()
        self.assertEqual(self.settle()['portal10']['visual22'],'ambiguous')
        self.assertTrue(all(kind=='detected' for kind, in self.w.verify.db.execute('SELECT kind FROM app_delivery')))

    def test_two_different_colours(self):
        self.main()
        self.main(color='red',offset=1,suffix='next',num='TST023')
        self.side()
        self.assertEqual(self.settle()['portal10']['visual22'],'visual')

    def test_competing_sides(self):
        self.main()
        self.side()
        self.side(offset=1)
        self.assertEqual(self.settle()['portal10']['visual22'],'ambiguous')

    def test_wrong_type(self):
        self.main(kind='suv')
        self.side()
        self.assertEqual(self.settle()['portal10']['visual22'],'different')

    def test_wrong_colour(self):
        self.main(color='red')
        self.side()
        self.assertEqual(self.settle()['portal10']['visual22'],'different')

    def test_no_matching_time(self):
        self.main()
        self.side(offset=6)
        self.assertEqual(self.settle()['portal10']['grade'],'late')
        self.w.side_image22.assert_not_called()

    def test_opposite(self):
        self.main()
        self.side(opposite=True)
        self.assertEqual(self.settle()['portal10']['visual22'],'opposite')

    def test_missing_picture(self):
        self.main()
        self.side()
        self.w.side_image22.side_effect=TimeoutError()
        row=self.settle()
        self.assertEqual(row['portal10']['visual22'],'missing')
        self.assertEqual(self.w.route20(row),'detected')

    def test_manual_wins(self):
        row=self.main()
        self.side()
        w=self.w
        self.assertTrue(w.verify.decide(dict(id=self.uid,ver=row['ver'],action='manual',direction='out',num='TST022',apply=False))['saved'])
        self.assertEqual(self.settle()['review']['direction'],'out')
        w.side_image22.assert_not_called()

    def test_plate_present_do_not_downgrade(self):
        self.side(plate=True,num='TST031')
        self.main()
        self.assertEqual(self.settle()['portal10']['grade'],'late')
        self.w.side_image22.assert_not_called()

    def test_reconfiguration(self):
        self.main()
        self.side()
        w=self.w
        self.assertTrue(w.admin10(w.verify,dict(index=0,rev=1,port=self.p),True)['saved'])
        self.assertEqual(self.settle()['portal10']['grade'],'late')
        w.side_image22.assert_not_called()

    def test_config(self):
        w=self.w
        for n in (False,0,11,'3'):
            with self.assertRaises(ValueError):w.validate10(dict(self.p,seconds22=n),True)
        w.OL=None
        with self.assertRaises(ValueError):w.validate10(self.p,True)
        self.assertIsNone(w.traits22(dict(color='unknown',kind='van')))
        self.assertIsNone(w.traits22(dict(color='white',kind='car')))
        self.assertEqual(w.traits22(dict(color='gray',kind='station_wagon')),('grey','wagon'))
        self.assertEqual(w.simulate10(self.p)['visual22'],['visual','different','different','time','ambiguous','opposite'])

    def test_strong_exit_remains_exit(self):
        w=self.w
        t=self.t
        path=[(56,81),(31,65),(32,50),(32,40),(31,27)]
        self.side(opposite=True)
        w.ingest(dict(type='end',after=dict(id=self.uid,camera=w.CAM,label='car',frame_time=t+6,
            start_time=t,end_time=t+6,recognized_license_plate='TST022',recognized_license_plate_score=.99,
            path_data=[[[x/100,y/100],t+i] for i,(x,y) in enumerate(path)])))
        e,s,_=w.jobs.get_nowait()
        row=w.verify.finish(e,s,dict(lpr='TST022',source='interval',vehicle=dict(typ='van',farg='white'),reads=[]))
        w.verify.done(e['id'])
        self.assertEqual(row['dir'],'out')
        r=self.settle()
        self.assertEqual((r['portal10']['visual22'],r['portal10']['grade'],r['dir']),('visual','cross','out'))
        self.assertEqual(r['levels19']['plate'],'wait')

    def test_side_image_pipeline(self):
        w=load_worker(generate(mode='gate'))
        w.OL='mock'
        w.MODEL='local'
        t=self.t
        r=dict(uid=self.uid,cam='other',at=t)
        event=dict(id=self.uid,camera='other',label='car',start_time=t-2,end_time=t+2)
        w.call=Mock(side_effect=[event,dict(models=[dict(name='local')]),b'jpeg'])
        w.cv2.imdecode=Mock(return_value=Mock(shape=(120,300,3)))
        w.np.frombuffer=Mock()
        w.np.uint8='uint8'
        w.encode=Mock(return_value='image')
        w.ask=Mock(return_value=dict(color='white',kind='van'))
        self.assertEqual(w.side_image22(r),('white','van'))
        self.assertEqual(w.ask.call_args.args[2],['color','kind'])
        self.assertIn('crop=1',w.call.call_args.args[0])
        w.call=Mock(return_value=dict(event,camera='wrong'))
        self.assertIsNone(w.side_image22(r))
        self.assertEqual(w.ask.call_count,1)
