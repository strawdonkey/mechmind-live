"""Run from the root with python3 -m unittest discover -s tests -v."""
import json
from pathlib import Path
import unittest

from examples.replay import demo, Tracker
from tracker import valid_config


class TestTracking(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.t = Tracker("gate", "A", "B", clock=lambda: self.now)

    def zone(self, ts, *zones, **extra):
        return self.t.feed("events", {"type": "update", "after": {
            "camera": "gate", "label": "car", "id": "test", "frame_time": ts,
            "current_zones": list(zones), **extra,
        }})

    def lpr(self, value="abc 123", **extra):
        return self.t.feed("tracked_object_update", {
            "camera": "gate", "type": "lpr", "id": "test",
            "plate": value, "score": .96, **extra
        })

    def test_roundtrip(self):
        self.assertEqual([d["direction"] for d in demo()], ["in", "out"])

    def test_late_lpr(self):
        self.zone(1, "B")
        self.assertIsNone(self.zone(2, "A"))
        result = self.lpr("Tst-12x")
        self.assertEqual((result["plate"], result["direction"]), ("TST12X", "out"))

    def test_lpr_inline(self):
        self.zone(1, "A")
        result = self.zone(2, "B", recognized_license_plate="ABC123",
                           recognized_license_plate_score=.92)
        self.assertEqual(result["direction"], "in")

    def test_duplicates(self):
        self.lpr()
        self.zone(1, "A")
        self.assertIsNotNone(self.zone(2, "B"))
        self.assertIsNone(self.lpr())
        self.assertIsNone(self.zone(3, "B"))

    def test_unrelated_data(self):
        self.zone(1, "A")
        self.zone(2, "B")
        for extra in ({"camera": "street"}, {"id": "other"}, {"type": "face"},
                      {"score": .3}, {"score": "0.95"}, {"score": True}):
            self.assertIsNone(self.lpr(**extra))

    def test_invalid_plate(self):
        self.zone(1, "A")
        self.zone(2, "B")
        for plate in ["ABC", "A00123", "ABC12!", "ABC0123", None, 123]:
            self.assertIsNone(self.lpr(plate))

    def test_conflict_before_crossing(self):
        self.lpr()
        self.lpr("DEF123")
        self.zone(1, "A")
        self.assertIsNone(self.zone(2, "B"))

    def test_zone_ambiguity_and_order(self):
        self.lpr()
        self.zone(2, "A")
        self.assertIsNone(self.zone(3, "A", "B"))
        self.assertIsNone(self.zone(1, "B"))
        self.assertIsNone(self.zone(4, "B", label="person"))
        self.assertIsNone(self.zone(5, "B", false_positive=True))

    def test_expiry(self):
        self.lpr()
        self.zone(1, "A")
        self.now += 301
        self.assertIsNone(self.zone(2, "B"))
        self.assertEqual(self.t.tracks["test"].plate, "")

    def test_bad_messages(self):
        for data in (None, {}, [], "bad", {"type": "update", "after": None}):
            self.assertIsNone(self.t.feed("events", data))

    def test_config(self):
        cfg = {"prefix": "site/frigate", "camera": "gate", "outside": "A", "inside": "B"}
        self.assertTrue(valid_config(cfg))
        self.assertFalse(valid_config({**cfg, "inside": "A"}))
        self.assertFalse(valid_config({**cfg, "prefix": "site/#"}))

    def test_metadata(self):
        folder = Path("custom_components/mechmind_live")
        self.assertEqual(json.loads((folder/"manifest.json").read_text())["domain"], folder.name)
        for lang in ("sv", "en"):
            cfg = json.loads((folder/f"translations/{lang}.json").read_text())
            self.assertEqual(set(cfg["config"]["step"]["single"]["data"]),
                             {"prefix", "camera", "outside", "inside", "include_plate"})
