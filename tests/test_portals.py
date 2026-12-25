"""Replay normalized Frigate messages without a real camera, AI or MQTT."""
import time
import unittest
from test_workshop import generate, load_worker


class PassageTests(unittest.TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode="gate",sync_app=True))
        w.index=w.Index(":memory:")
        w.locations=w.Places(":memory:")
        w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.rev=0
        self.t=time.time()-70
        self.port=dict(w.default10(w.verify),cameras=[
            dict(id="outside",side="yard",label=""),
            dict(id="inside",side="shop",label=""),
            dict(id="lift",side="lift",label="Bay")])
        self.save(self.port)

    def save(self,p,i=0):
        w=self.w
        reply=w.admin10(w.verify,dict(index=i,rev=self.rev,port=p),True)
        self.assertTrue(reply.get("saved"),reply)
        self.rev=reply["rev"]

    def car(self,cam,ys,dt=0,num="TST001",suffix="demo",score=.99):
        t=self.t+dt
        uid=str(int(t))+"-"+suffix
        event=dict(camera=cam,id=uid,start_time=t,end_time=t+4,frame_time=t+4,label="car",
                   recognized_license_plate=num,recognized_license_plate_score=score,
                   path_data=[[[.35,y/100],t+i] for i,y in enumerate(ys)])
        self.w.ingest(dict(after=event,type="end"))
        return uid

    def finish(self):
        w=self.w
        e,s,_=w.jobs.get_nowait()
        result=w.analyse(e,s,False)
        r=w.verify.finish(e,s,result)
        w.index.add(result,False)
        w.verify.done(e['id'])
        return r

    def test_late_no_transfer(self):
        w=self.w
        uid=self.car(w.CAM,[53,61,72])
        r=self.finish()
        self.assertEqual(r["status"],"wait")
        self.assertEqual(w.index.search()["rows"][0]["grade10"],"late")
        self.assertEqual(w.locations.report()["active"],[])
        self.assertEqual(w.verify.db.execute("SELECT COUNT(*) FROM app_delivery").fetchone()[0],0)
        self.assertEqual(w.check_delivery(w.verify,dict(id=uid),False)['state'],'review10')

    def test_paired_entry_only_once(self):
        w=self.w
        self.car('outside',[10,20,30],-7)
        uid=self.car(w.CAM,[51,58,66])
        self.car(w.CAM,[51,58,66])
        r=self.finish()
        self.assertEqual((r["portal10"]["grade"],r["status"]),("pair","auto"))
        self.assertEqual(w.locations.report()["active"][0]["side"],"shop")
        self.assertTrue(w.jobs.empty())
        self.assertEqual(w.verify.db.execute("SELECT id,state FROM app_delivery").fetchall(),[(uid,"queued")])

    def test_reverse_order_and_exit(self):
        w=self.w
        uid=self.car(w.CAM,[47,41,31])
        self.assertEqual(self.finish()['status'],'wait')
        self.car('inside',[80,72,61],-10)
        r=w.verify.read(uid)
        self.assertEqual((r['portal10']['grade'],r['dir'],r['status']),('pair','out','auto'))
        self.assertEqual(w.index.search()['total'],1)
        self.assertEqual(w.locations.report()['active'][0]['side'],'yard')

    def test_non_matches(self):
        w=self.w
        self.car("outside",[5,12,23],-9,num="TST002")
        self.car("outside",[5,12,23],-40)
        self.car("outside",[5,12,23],-11,score=.15)
        self.car("outside",[16,16,16],-6)
        self.car("outside",[5,12,23],3)
        self.car(w.CAM,[53,62,69])
        self.assertEqual(self.finish()["portal10"]["grade"],"late")

    def test_still_internal_and_strict(self):
        w=self.w
        self.car(w.CAM,[12,12,12])
        self.car(w.CAM,[53,54,55],5)
        self.car(w.CAM,[78,84,95],10)
        self.save(dict(self.port,strict=True))
        self.car(w.CAM,[52,61,69],16)
        self.assertTrue(w.jobs.empty())
        self.car(w.CAM,[25,45,68],22)
        self.assertEqual(self.finish()['portal10']['grade'],'cross')
        self.save(self.port)
        self.car(w.CAM,[54,61,70],31)
        self.assertTrue(w.jobs.empty())
        self.car("lift",[15,25,33],38)
        self.assertEqual(w.locations.report()['active'][0]['lift10'],'Bay')

    def test_config_and_isolation(self):
        w=self.w
        other=dict(self.port,name="Secondary",primary="cam2",cameras=[dict(id="alt",side="yard",label="")])
        self.save(other,1)
        self.assertEqual(w.admin10(w.verify,dict(index=1,rev=self.rev,port=self.port),True)['error'],'duplicate')
        self.assertEqual(w.admin10(w.verify,dict(index=1,rev=0,port=other),True)['error'],'stale')
        self.car("outside",[11,27,42],-7)
        self.car("cam2",[53,64,76])
        self.assertEqual(self.finish()["portal10"]["grade"],"late")
        self.car("alt",[11,27,42],-8)
        row=w.index.search()["rows"][0]
        self.assertEqual((row['grade10'],row['door10']),("pair","Secondary"))
        self.assertEqual(w.verify.db.execute("SELECT COUNT(*) FROM app_delivery").fetchone()[0],0)

    def test_simulation_has_no_side_effects(self):
        w=self.w
        db=w.verify.db
        before=db.total_changes
        r=w.simulate10(self.port)
        self.assertEqual(r['rows'],['cross','late','pair','late','late','insideMove','gateOutside','insideMove'])
        self.assertEqual(before,db.total_changes)
        self.assertTrue(w.jobs.empty())
        self.assertEqual(w.index.search()['total'],0)

