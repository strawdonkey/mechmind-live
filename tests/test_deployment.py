"""Synthetic, offline workshop profile, passage, archive and sync tests."""
import base64
import json
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

from test_workshop import ROOT, generate, installation, load_worker

NAS = dict(storage="nas", mount="/mnt/demo", archive_name="sample")


class DeploymentTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.w = w = load_worker(generate(**NAS))
        w.ARCHIVE = Path(self.tmp.name)
        self.marker = w.ARCHIVE / ".mechmind-live"
        w.index = w.Index(":memory:")
        w.locations = w.Places(":memory:")
        w.verify = w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.jpeg = b"\xff\xd8test\xff\xd9"
        self.pic = base64.b64encode(self.jpeg).decode()

    def event(self):
        w = self.w
        t = time.time() - 60
        uid = str(int(t)) + "-demo"
        e = dict(id=uid, camera=w.CAM, label="car", start_time=t, frame_time=t+6, end_time=t+6)
        num = "TST001"
        state = dict(seq=[w.OUTSIDE,w.INSIDE], scores={num:.99}, best=num, points=[], moved=t+3)
        r = w.fallback(e,state)
        r.update(source="clip",reads=[num,num])
        w.verify.finish(e,state,r)
        w.index.add(r,False)
        w.store86(uid,False,t,self.pic,"preview")
        return uid

    def change(self, uid, **fields):
        w = self.w
        f = w.edit_request(dict(id=uid, op="form", test=False))
        req = dict(op="correct",id=uid,previous=f["num"],num=f["num"],side="",
                   rev=f["rev"],stamp=f["stamp"],ver86=f["ver86"])
        self.assertTrue(w.edit_request({**req,**fields})["saved"])

    def test_profile(self):
        conf = generate(network="", ai=True, ollama="http://vision.lan:11434",
                        model="demo", frames="0", tls=True, **NAS)
        stack = installation.compose(conf)
        self.assertNotIn("networks:",stack)
        self.assertEqual(stack.count("target: /archive"),1)
        self.assertIn("create_host_path: false",stack)
        self.assertIn('source: "/mnt/demo"',stack)
        self.assertIn('MM_MQTT_PASSWORD: "$',stack)
        program=stack.split("      - |\n")[-1].split("\nvolumes:")[0]
        self.assertLess(len(program),120000)
        with patch("builtins.exec") as run:
            eval(compile(program.strip().replace("\n        ","\n"),"stack","exec"))
        self.assertEqual(run.call_args.args[0].co_code,compile(
            (ROOT/"worker.txt").read_text(),"worker.txt","exec").co_code)
        self.assertNotIn("/archive",installation.compose(generate()))
        self.assertFalse(generate()["sync_app"])
        for bad in (dict(mount="/"),dict(mount="/etc"),dict(mount="/mnt/../etc"),
                    dict(archive_name=".."),dict(mount="/mnt/x\nfake: value"),
                    dict(mount="/srv/$demo"),dict(storage="other"),dict(mode="other")):
            with self.assertRaises(ValueError):
                generate(**{**NAS,**bad})

    def test_archive_recovery_move_and_prune(self):
        w = self.w
        uid = self.event()
        with self.assertRaises(FileNotFoundError):
            w.reconcile_archive()
        self.assertEqual(w.picture86(uid,False)[0],self.pic)
        self.marker.touch()
        w.reconcile_archive()
        root = w.archive_root()
        self.assertEqual((root/"TST001"/(uid+".jpg")).read_bytes(),self.jpeg)
        self.assertFalse(w.index.db.execute("SELECT id FROM mini86").fetchall())
        self.assertEqual(w.picture86(uid,False)[0],self.pic)
        with patch.object(w,"put_file",side_effect=AssertionError):
            w.reconcile_archive()
        self.change(uid,num="TST002",direction86="out",note86="Demo")
        w.reconcile_archive()
        self.assertFalse((root/"TST001").exists())
        item = json.loads((root/"TST002"/(uid+".json")).read_text())
        self.assertEqual((item["num"],item["dir"],item["desc"]),("TST002","out","Demo"))
        self.assertEqual(w.picture86(uid,False)[0],self.pic)
        with patch.object(time,"time",return_value=time.time()+9*86400):
            w.reconcile_archive()
        self.assertFalse(list(root.rglob("*.json"))+list(root.rglob("*.jpg")))
        self.assertTrue(self.marker.exists())

    def test_no_test_export_or_symlink(self):
        w = self.w
        self.marker.touch()
        self.event()
        w.index.db.execute("UPDATE events SET test=1")
        w.reconcile_archive()
        self.assertFalse(list(w.archive_root().iterdir()))
        w.archive_root().rmdir()
        (w.ARCHIVE/"sample").rmdir()
        (w.ARCHIVE/"sample").symlink_to(w.ARCHIVE)
        with self.assertRaises(ValueError):
            w.reconcile_archive()

    def test_gate_and_own(self):
        w = self.w
        def path(y):
            return w.gate85({"paths85":{"path":{i:(35,v) for i,v in enumerate(y)}}})
        self.assertEqual(path([10,25,42,61])["direction"],"in")
        self.assertEqual(path([82,60,35,18])["direction"],"out")
        self.assertFalse(path([10,10,11,10]))
        w.cfg["sync_app"]=True
        gate=w.gate_config(w.verify)
        w.gate_request(w.verify,dict(gate,own=["tst-001"]),True)
        uid=self.event()
        self.assertEqual(w.check_delivery(w.verify,dict(id=uid),False)["state"],"own")
        self.assertTrue(w.index.search()["rows"][0]["own"])

    def test_relay_opt_in_and_update(self):
        w=self.w
        c=Mock()
        w.relay_tick(c)
        c.publish.assert_not_called()
        w.cfg["sync_app"]=True
        w.relay_ping.update(at=time.time(),pong=time.time())
        uid=self.event()
        def send():
            w.relay_tick(c)
            topic,body,_,retained=c.publish.call_args.args
            self.assertEqual(topic,w.BASE+"/app/request")
            self.assertFalse(retained)
            msg=json.loads(body)
            w.relay_ack(dict(token=msg["token"],code=200))
            return msg["event"]
        a=send()
        self.change(uid,direction86="out",note86="Demo")
        b=send()
        self.assertEqual(a["id"],b["id"])
        self.assertEqual((b["kind"],b["description"]),("exited","Demo"))

