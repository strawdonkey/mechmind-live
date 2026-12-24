"""Policy tests with an isolated database and no network."""
import json
from pathlib import Path
import tempfile
import time
from types import SimpleNamespace
import unittest

from test_workshop import load_worker, generate


class RulesTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.w = load_worker(generate(ai=True, frames="0", ollama="http://vision", model="demo"))
        self.path = str(Path(tmp.name) / "places.db")
        self.connect()
        self.addCleanup(lambda: self.w.locations.db.close())

    def connect(self):
        self.w.locations = self.w.Places(self.path)
        self.w.verify = self.w.Verifier(self.w.locations)
        self.policy = self.w.locations.policies
        self.defaults = self.w.DEFAULT_RULES

    def request(self, action="save", rev=0, **changes):
        return self.policy.request(dict(action=action, rev=rev, rules=dict(self.defaults, **changes)))

    def cross(self, num="ABC123", tries=2, offset=0):
        t = int(time.time()) - 25 + offset
        return self.w.verify.finish(dict(id=str(t)+"-sample",start_time=t,end_time=t+4),
            dict(seq=["zone_a","zone_b"],scores={num:.90}),
            dict(lpr=num, reads=[num]*tries, source="clip"))

    def test_preview_has_no_side_effects(self):
        db = self.w.locations.db
        before = db.total_changes
        for num, status in [("abc-123","auto"),(" abc 12a ","auto"),("AB12C3","wait"),("ABC12Å","wait")]:
            result = self.policy.request(dict(action="preview", rules=self.defaults,
                example=dict(number=num, score=85, reads=2)))
            self.assertEqual(result["status"],status)
        self.assertEqual(db.total_changes,before)
        self.assertEqual(self.policy.rev,0)

    def test_persistence_and_stale_editor(self):
        self.assertEqual(self.request(hours=96)["rev"],1)
        self.connect_again()
        self.assertEqual(self.policy.current["hours"],96)
        self.assertIn("error",self.request(hours=120))
        self.assertEqual(self.w.locations.report()["review_hours"],96)
        self.assertEqual(self.request(rev=1,hours=96)["rev"],1)

    def connect_again(self):
        self.w.locations.db.close()
        self.connect()

    def test_invalid_or_retained(self):
        for changes in [dict(digits=False,letter=False),dict(minimum=True),dict(hours=-1),
                        dict(duplicate=0),dict(manual=1),dict(reads=1),dict(regex=".*")]:
            self.assertIn("error", self.request(**changes))
        self.assertEqual(self.policy.rev,0)
        msg=SimpleNamespace(retain=True,payload=json.dumps(dict(action="read",nonce="a"*24)))
        self.assertIsNone(self.w.rules_message(msg))
        msg.retain=False
        self.assertEqual(self.w.rules_message(msg)["op"],"policy6")

    def test_prevent_new_manual_and_automatic_placements(self):
        self.request(letter=False)
        row=self.cross("ABC12A")
        self.assertEqual(row["status"],"wait")
        self.assertIn("error",self.w.verify.decide(dict(id=row["id"],ver=1,num="ABC12A",
                                                      action="manual",direction="in",apply=True)))
        self.assertFalse(self.w.locations.report()["active"])
        self.assertEqual(self.cross(offset=2)["status"],"auto")
        self.assertEqual(len(self.w.fixture()["results"]),5)

    def test_thresholds(self):
        self.request(reads=3)
        self.assertEqual(self.cross()["status"],"wait")
        self.assertEqual(self.cross("ABC12A",3,1)["status"],"auto")
        self.request(rev=1,minimum=91)
        self.assertEqual(self.cross("DEF123",3,2)["status"],"wait")
        self.request(rev=2,manual=True)
        self.assertEqual(self.cross("GHI123",3,3)["status"],"wait")

    def test_late_evidence_uses_original_policy(self):
        first=self.cross()
        self.request(digits=False)
        self.w.verify.remember(self.w.CAM,first["id"],first["end"],"ABC123",.99)
        self.assertEqual(self.w.verify.read(first["id"])["status"],"auto")
        self.assertEqual(self.cross("DEF123",offset=1)["status"],"wait")
