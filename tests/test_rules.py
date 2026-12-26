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

    def test_international_names_and_collision(self):
        for num in ("AB-123-CD","AB123CD","M-AB 1234","B-A 1","MÜ-A 123H"):
            self.assertIsNone(self.w.plate(num))
        result = self.policy.request(dict(action="preview",rules=dict(self.defaults,fr=True,it=True),
            example=dict(number="AB-123-CD",score=90,reads=2)))
        self.assertEqual(result["matches"],["Frankrike","Italien"])
        self.assertEqual(result["status"],"auto")
        self.assertIsNone(self.w.plate("AB123CD"))
        self.request(fr=True,it=True,de=True)
        for num in ("AB-123-CD","AB123CD","M-AB 1234","B-A 1","MÜ-A 123H","B-X 127E"):
            self.assertIsNotNone(self.w.plate(num))
        for bad in ("ABC-DE 1234","M-A 000","M-A 001","AB_123CD","A1",".*","D-Ü1"):
            self.assertIsNone(self.w.plate(bad))
        self.assertEqual(self.cross("AB123CD")["status"],"auto")
        self.assertEqual(self.w.locations.report()["active"][0]["num"],"AB123CD")

    def test_custom_masks_and_invalid_input(self):
        for masks in [[".*"],["AAAA"],["AAA*"],["AA999999999"],["AA9"]*13,[""],"AAAA9",[False]]:
            self.assertIn("error",self.request(masks=masks))
        result=self.request(masks=["aa-9999","AA9999","9-aaa-999"],digits=False,letter=False)
        self.assertEqual(result["rules"]["masks"],["AA9999","9AAA999"])
        self.connect_again()
        self.assertEqual(self.w.plate("1-bcd-567"),"1BCD567")
        self.assertTrue(self.w.permitted("ab 1234",self.policy.current))
        self.assertFalse(self.w.permitted("ABC123",self.policy.current))
        self.assertEqual(self.cross("1BCD567")["status"],"auto")
        self.assertEqual(self.cross("ABC123",offset=3)["status"],"wait")

    def test_migrate_v6(self):
        old={k:v for k,v in self.defaults.items() if k not in self.w.EXTRA_FORMATS}
        old.update(minimum=93,letter=False)
        with self.w.locations.db as db:
            db.execute("INSERT INTO live_rules VALUES(?,?,?)",(2,time.time(),json.dumps(old)))
        self.connect_again()
        self.assertEqual(self.policy.current,dict(old,**self.w.EXTRA_FORMATS))
        self.assertEqual(self.policy.rev,2)
        self.assertIn("error",self.policy.request(dict(action="save",rev=2,rules=old)))

    def test_lpr_and_review_with_longer_numbers(self):
        self.request(de=True)
        now=time.time()-5
        uid=str(int(now))+"-long"
        for i,z in enumerate(["zone_a","zone_b"]):
            self.w.ingest(dict(after=dict(camera=self.w.CAM,label="car",current_zones=[z],
                start_time=now,frame_time=now+i,id=uid,end_time=(now+2 if i else None),
                recognized_license_plate="HH-AB 1234",recognized_license_plate_score=.92),
                type=["new","end"][i]))
        item,state,_=self.w.jobs.get_nowait()
        self.assertEqual(state["best"],"HHAB1234")
        row=self.w.verify.finish(item,state,dict(lpr=state["best"],reads=["HHAB1234"]*2,source="clip"))
        self.assertEqual(row["status"],"auto")
        self.assertTrue(self.w.verify.decide(dict(id=uid,ver=1,num="MÜ-AB 4321",
                         action="manual",direction="in",apply=True))["saved"])
        self.assertEqual(self.w.locations.report()["active"][0]["num"],"MÜAB4321")
