"""Synthetic crossings, late plate evidence, manual truth and local HA receipts."""
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from test_workshop import load_worker, generate


class VerificationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.w = w = load_worker(generate(ai=True, frames="0", ollama="http://vision",
                                           model="demo:v1", witnesses="inside_cam",
                                           motion_in="left_to_right"))
        self.path = str(Path(self.tmp.name) / "places.db")
        self.connect()
        self.addCleanup(lambda: self.w.locations.db.close())
        self.t = int(time.time()) - 25

    def connect(self):
        self.w.locations = self.w.Places(self.path)
        self.w.verify = self.v = self.w.Verifier(self.w.locations)

    def passage(self, n=0, plate='ABC123', score=.91, ai='ABC123', direction='in', motion='unknown'):
        t = self.t + n
        item = dict(id=str(t)+"-sample",start_time=t,end_time=t+4,frame_time=t+4,
                    camera=self.w.CAM,label='car')
        state = dict(seq={'in':['zone_a','zone_b'],'out':['zone_b','zone_a'],
                          'reverse':['zone_a','zone_b','zone_a']}[direction],
                     scores={plate:score} if plate else {})
        result = dict(lpr=plate,plate_candidate=ai,reads=[ai]*2 if ai else [],
                      image_motion=motion,source='clip')
        return self.v.finish(item,state,result)

    def test_conflict_and_revision(self):
        row=self.passage(ai="ABC12A")
        self.assertEqual(row["status"],"conflict")
        self.assertFalse(self.w.locations.report()["active"])
        edit=dict(id=row["id"],ver=1,num="ABC12A",direction="in",action="manual",apply=True)
        self.assertTrue(self.v.decide(edit)["saved"])
        self.assertIn("error",self.v.decide(edit))
        self.assertEqual(self.w.locations.report()["active"][0]["num"],"ABC12A")
        self.assertEqual(self.v.read(row["id"])["first"]["prediction"],"ABC123")
        self.assertEqual(self.v.batch(dict(ack=[[row["id"],1]]))["remaining"],1)
        self.assertEqual(self.v.batch(dict(ack=[[row["id"],2]]))["remaining"],0)

    def test_correction_is_not_a_hit(self):
        row=self.passage()
        self.v.decide(dict(id=row["id"],ver=1,num="ABC12A",direction="out",action="manual"))
        day=self.w.datetime.fromtimestamp(row['ts'],self.w.SITE_TZ).date().isoformat()
        stats=self.v.dashboard(dict(day=day))['stats']
        self.assertEqual((stats['matched'],stats['sampled'],stats['direction_ok']), (0,1,0))
        self.assertFalse(self.w.locations.report()["active"])
        self.v.remember(self.w.CAM,row['id'],self.t+4,'XYZ987',0.99)
        self.assertEqual(self.v.read(row['id'])['ver'],2)

    def test_witness_requires_matching_camera_plate_and_time(self):
        row=self.passage(ai='')
        for cam,t,p in [('ignored',self.t+5,'ABC123'),('inside_cam',self.t-16,'ABC123'),
                        ('inside_cam',self.t+3,'ABC12A')]:
            self.v.remember(cam,str(t)+'-check',t,p,.99)
        self.assertEqual(self.v.read(row['id'])['status'],'wait')
        self.v.remember('inside_cam',str(self.t)+'-extra',self.t+6,'ABC123',.99)
        self.assertEqual(self.v.read(row['id'])['status'],'auto')
        self.assertEqual(self.w.locations.report()['active'][0]['side'],'shop')

    def test_unreliable_and_turnaround(self):
        self.assertEqual(self.passage(score=.40)['status'],'wait')
        self.assertEqual(self.passage(1,direction='reverse')['status'],'wait')
        self.assertEqual(self.passage(2,motion='right_to_left')['status'],'conflict')
        self.assertEqual(self.passage(3,plate='',ai='')['status'],'seen')
        self.assertFalse(self.w.locations.report()['active'])

    def test_repeated_delivery_and_duplicate(self):
        a=self.passage()
        self.assertEqual(self.passage(),a)
        self.assertEqual(self.passage(3)['status'],'wait')
        self.assertEqual(len(self.w.locations.report()['active']),1)
        self.assertEqual(self.v.batch({})['remaining'],2)
        self.assertEqual(self.passage(5,direction='out')['status'],'auto')

    def test_inbox_replay_and_reference_after_restart(self):
        item=dict(id=str(self.t)+'-persist',start_time=self.t,end_time=self.t+2)
        self.v.stage(item,dict(seq=[]))
        self.w.jobs.get_nowait()
        self.w.locations.db.close()
        self.connect()
        self.v.pump()
        self.assertEqual(self.w.jobs.get_nowait()[0]['id'],item['id'])
        self.v.done(item['id'])
        self.assertEqual(self.v.dashboard({})['backlog'],0)
        self.passage()
        self.w.locations.db.close()
        self.connect()
        self.assertEqual(self.v.batch({})['remaining'],1)
        with patch.object(time,'time',return_value=time.time()+20*86400):
            self.v.clean()
            self.assertEqual(self.v.batch({})['remaining'],0)
            self.assertTrue(self.w.locations.report()['active'][0]['old'])

    def test_old_review_cannot_reverse_newer_visit(self):
        first=self.passage(ai='')
        self.passage(17,direction='out')
        self.v.decide(dict(id=first['id'],ver=1,num='ABC123',direction='in',action='manual',apply=True))
        self.assertEqual(self.w.locations.report()['active'][0]['side'],'yard')

    def test_reject_and_skip(self):
        a=self.passage()
        self.v.decide(dict(id=a['id'],ver=1,action="reject"))
        self.assertFalse(self.w.locations.report()['active'])
        b=self.passage(5,plate='',ai='')
        self.v.decide(dict(id=b['id'],ver=1,action="skip"))
        self.assertEqual(self.v.dashboard({})['count'],0)
        self.assertEqual(self.v.dashboard({})['stats']['sampled'],0)

    def test_isolated_selftest(self):
        self.assertEqual(self.w.fixture()["results"],["auto","conflict","wait","wait","auto"])
        self.assertEqual(self.v.dashboard({})['stats']['observations'],0)
