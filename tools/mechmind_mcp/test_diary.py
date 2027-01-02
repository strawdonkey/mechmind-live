import json
import sqlite3
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
import diary


class DiaryTests(unittest.TestCase):
    def test_projection(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            db, cache = path / "places.db", path / "snapshot"
            now = datetime(2027, 1, 2, 10, tzinfo=diary.ZONE).timestamp()
            con = sqlite3.connect(db)
            con.execute("CREATE TABLE verified(id TEXT PRIMARY KEY, ts REAL, ver INTEGER, data TEXT)")
            def add(hours, **fields):
                v = dict(dir="in", status="auto", prediction="SECRET", note86="SECRET")
                v.update(fields)
                con.execute("INSERT INTO verified VALUES(?,?,1,?)",
                            (str(hours), now-hours*3600, json.dumps(v)))
            add(1, test=True)
            add(2, status="reject")
            add(3, portal10={"grade": "late"})
            add(4, dir="unknown")
            add(5, review={"direction": "out"})
            add(24, direction86="in", review={"direction": "out"}, duplicate=True)
            add(70, status="manual", portal10={"grade": "late"})
            add(200)
            add(-1)
            con.commit()
            con.close()
            before = db.read_bytes()
            with patch("diary.time.time", return_value=now):
                diary.publish(db, cache)
            self.assertEqual(before, db.read_bytes())
            self.assertNotIn("SECRET", cache.read_text())
            default = diary.report(path=cache, now=now)
            self.assertEqual(default["senaste_aktiva_dag"], "2027-01-02")
            self.assertEqual(default["datum"], "2027-01-02")
            self.assertEqual(len(default["passager"]), 1)
            result = diary.report("2027-01-01", path=cache, now=now)
            self.assertEqual(result["senaste_24h"], {"in": 0, "ut": 1})
            self.assertEqual(result["bortvalda_7d"], 4)
            self.assertEqual(result["passager"][0]["riktning"], "in")
            self.assertTrue(result["passager"][0]["möjlig_dublett"])
            self.assertEqual(result["dygn"]["2026-12-30"]["in"], 1)
            self.assertEqual(len(result["dygn"]), 7)
            with self.assertRaises(ValueError):
                diary.report("../../etc", path=cache, now=now)
            with self.assertRaises(ValueError):
                diary.report(path=cache, now=now+181)
            with self.assertRaises(ValueError):
                diary.report(path=path/"missing")
