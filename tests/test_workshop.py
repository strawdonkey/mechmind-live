"""Offline contract tests. No HA, MQTT, Frigate or Ollama process required."""
import base64
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
from types import ModuleType
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1] / "custom_components" / "mechmind_live"
spec = importlib.util.spec_from_file_location("installation", ROOT / "installation.py")
installation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(installation)

DEMO = dict(name="Demo", camera="demo_cam", outside="zone_a", inside="zone_b",
            width="960", height="540", broker="broker.local", port="1883",
            prefix="camera/demo", network="demo_lan", api="http://video:5000",
            web="https://video.local", hours="48", days="3", ai=False)


def generate(**options):
    return installation.profile({**DEMO, **options}, "UTC")


def load_worker(profile):
    stack = installation.compose(profile)
    value = re.search('MM_PROFILE: "([^"]+)"', stack)[1]
    code = (ROOT / "worker.txt").read_text(encoding="utf-8")
    mocks = {m: ModuleType(m) for m in ("cv2", "numpy", "paho", "paho.mqtt", "paho.mqtt.client")}
    mocks["cv2"].setNumThreads = lambda n: None
    mocks["paho"].mqtt = mocks["paho.mqtt"]
    mocks["paho.mqtt"].client = mocks["paho.mqtt.client"]
    module = ModuleType("worker")
    with patch.dict(sys.modules, mocks), patch.dict(os.environ, MM_PROFILE=value):
        exec(compile(code, "worker.txt", "exec"), module.__dict__)
    return module


class WorkshopTests(unittest.TestCase):
    def test_isolation(self):
        conf = generate(ollama="ignored", password="excluded", focus="ignored")
        self.assertFalse({"ollama", "password", "focus"}.intersection(conf))
        for bad in (dict(inside=DEMO["outside"]), dict(network="demo\nx: y"),
                    dict(api="http://user:pw@video"), dict(days="0"),
                    dict(broker="public.example.org"), dict(prefix="demo/#")):
            with self.assertRaises(ValueError):
                generate(**bad)
        with self.assertRaises(ValueError):
            generate(ai=True, frames="4", model="demo", ollama="http://vision")

    def test_program(self):
        profile = generate(ai=True, frames="2", ollama="http://vision", model="sample:v1",
                           focus="Hjul och takräcke")
        w = load_worker(profile)
        self.assertEqual(w.cfg, profile)
        self.assertEqual(w.OL, "http://vision/api")
        self.assertEqual(w.route(["zone_a", "zone_b"]), "in")
        self.assertEqual(w.route(["zone_b", "zone_a"]), "out")
        self.assertEqual(w.route(["zone_b"]), "unknown")
        self.assertEqual(w.route(["zone_b", "zone_a", "zone_b"]), "unknown")
        if shutil.which("docker") and subprocess.run(
            ["docker", "compose", "version"], capture_output=True
        ).returncode == 0:
            res = subprocess.run(["docker", "compose", "-p", "sample", "-f", "-",
                                  "config", "--format", "json"], check=True, text=True,
                                 input=installation.compose(profile), capture_output=True,
                                 env={**os.environ, "MM_MQTT_USER": "test", "MM_MQTT_PASSWORD": "test"})
            command = json.loads(res.stdout)["services"]["worker"]["command"][0]
            compile(command, "compose", "exec")

    def test_crossing_and_edit(self):
        w = load_worker(generate())
        w.index = w.Index(":memory:")
        w.locations = w.Places(":memory:")
        w.verify = w.Verifier(w.locations)
        now = time.time()
        uid = str(int(now))+"-demo"
        car = dict(id=uid, start_time=now, camera=w.CAM, label="car",
                   recognized_license_plate="ABC123", recognized_license_plate_score=0.93)
        for i, zone in enumerate(["zone_a", "zone_b"]):
            item = dict(car, current_zones=[zone], frame_time=now+i,
                        end_time=now+i if i else None)
            w.ingest(dict(after=item, type="end" if i else "new"))
        event, state, test = w.jobs.get_nowait()
        result = w.analyse(event, state, test)
        w.verify.finish(event, state, result)
        w.index.add(result, test)
        self.assertEqual(w.locations.report()["active"][0]["side"], "shop")
        self.assertEqual(w.index.search()["rows"][0]["num"], "ABC123")

        class Broker:
            def is_connected(self):
                return True

            def publish(self, topic, payload, qos, retain):
                self_check.assertFalse(retain)
                if "/reply/" in topic:
                    self.response = json.loads(json.loads(payload)[2])
                if topic.endswith("/matches"):
                    self.revision = json.loads(payload)["revision"]
                return self

            def wait_for_publish(self, timeout):
                pass

            def is_published(self):
                return True

        self_check = self
        client = Broker()
        request = dict(id=uid, op="form", nonce="f"*24, revision="stale")
        w.transmit(client, request)
        self.assertIn("error", client.response)
        request.update(revision=w.cfg["revision"])
        w.transmit(client, request)
        old = client.response
        request.update(op="correct", num="ABC12A", previous=old["num"],
                       stamp=old["stamp"], rev=old["rev"], side="yard")
        w.transmit(client, request)
        self.assertTrue(client.response["saved"])
        self.assertEqual(client.revision, w.cfg["revision"])
        self.assertEqual(w.index.search()["rows"][0]["original"], "ABC123")
        self.assertEqual(w.index.search()["rows"][0]["num"], "ABC12A")
        self.assertEqual(w.locations.report()["active"][0]["side"], "yard")
        w.index.db.close()
        w.locations.db.close()

    def test_local_vision(self):
        w = load_worker(generate(ai=True, frames="0", model="demo:v1",
                                 ollama="http://vision", focus="Takräcke"))
        calls = []

        def fake(url, body=None):
            if url == "http://vision/api/tags":
                return {"models": [{"name": "demo:v1"}]}
            self.assertEqual(url, "http://vision/api/chat")
            calls.append(body["messages"][0])
            data = dict(typ="Bil", farg="Blå", fabrikat="Demo", modell="X",
                        beskrivning="En blå bil", motion="left_to_right", skyltvy="visible")
            if "plate" in body["format"]["properties"]:
                data = {"plate": "ABC123"}
            return {"message": {"content": json.dumps(data)}}

        w.call = fake
        w.images = lambda e, s: ([(0, "a"), (1, "b")], [(1, 0, "c", None),
                                                          (2, 1, "d", None)], "test")
        r = w.analyse(dict(id="test", start_time=time.time()), dict(seq=[]), False)
        self.assertEqual(r["vehicle"]["farg"], "Blå")
        self.assertEqual(r["plate_candidate"], "ABC123")
        self.assertFalse(r["plate_verified"])
        self.assertIn("Takräcke", calls[0]["content"])
        self.assertEqual(len(calls), 3)

    def test_weekend(self):
        w = load_worker(generate())
        with tempfile.TemporaryDirectory() as tmp:
            db = str(Path(tmp) / "visits.db")
            p = w.Places(db)
            first = p.change(dict(op="enroll", num="ABC123", side="shop"), "", False)
            self.assertTrue(first["saved"])
            p.db.close()
            with patch.object(time, "time", return_value=time.time()+20*86400):
                p = w.Places(db)
                current = p.report()["active"][0]
                self.assertEqual(current["side"], "shop")
                self.assertTrue(current["old"])
                uid = current["id"]
                form = p.change(dict(op="form", id=uid), "", False)
                edit = dict(op="correct", id=uid, num="ABC12A", side="yard",
                            rev=form["rev"], previous=form["num"], stamp=form["stamp"])
                self.assertTrue(p.change(edit, "", False)["saved"])
                self.assertIn("error", p.change(edit, "", False))
                self.assertEqual(p.report()["active"][0]["num"], "ABC12A")
                self.assertEqual(p.report()["active"][0]["side"], "yard")
                form = p.change(dict(op="form", id=uid), "", False)
                self.assertEqual(len(form["history"]), 1)
                edit.update(side="gone", rev=form["rev"], previous=form["num"], stamp=form["stamp"])
                self.assertTrue(p.change(edit, "", False)["saved"])
                self.assertFalse(p.report()["active"])
                p.db.close()

    def test_no_ai_or_test_position(self):
        w = load_worker(generate())
        uid = str(int(time.time())) + "-sample"
        result = w.analyse(dict(id=uid, start_time=time.time()), dict(seq=[]), True)
        self.assertEqual(result["event_type"], "test")
        self.assertIsNone(w.OL)
        p = w.Places(":memory:")
        r = p.change(dict(op="correct", id=uid, test=True, num="ABC123",
                          previous="", stamp=0, rev=0, side="shop"), "", True)
        self.assertTrue(r["saved"])
        self.assertFalse(p.report()["active"])
        p.db.close()

    @unittest.skipUnless(shutil.which("node"), "Node required")
    def test_panel(self):
        subprocess.run(["node", "--check", str(ROOT / "workshop.js")], check=True)
