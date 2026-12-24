"""Simulate site transitions independently of a Home Assistant installation."""
import importlib
from pathlib import Path
import sys
import types
import unittest

pkg = types.ModuleType("flow_test")
pkg.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/mechmind_live")]
sys.modules[pkg.__name__] = pkg
Session = importlib.import_module("flow_test.runtime").Session
Flow = importlib.import_module("flow_test.flows").Flow
scenarios = importlib.import_module("flow_test.scenarios")


class TestFlows(unittest.TestCase):
    def setUp(self):
        self.map = scenarios.workshop()
        self.events = []
        self.s = Session(self.map, True, self.events.append)

    def simulate(self, number):
        self.s.scenario = list(scenarios.SCENARIOS)[number]
        self.s.advance(True)
        return self.s.latest

    def test_one_move_two_witnesses(self):
        last = self.simulate(0)
        self.assertEqual(last["cameras"], ["cam05", "cam06"])
        self.assertEqual(self.s.flow.counts["confirmed"], 1)
        self.assertEqual(last["position"], "port1_inne")

    def test_forbidden(self):
        last = self.simulate(1)
        self.assertEqual(last["status"], "conflict")
        self.assertEqual(last["position"], "port1_inne")
        self.assertEqual(last["observed"], "grind")

    def test_full_visit(self):
        self.assertEqual(self.simulate(2)["position"], "grind")
        self.assertEqual(self.s.flow.counts["confirmed"], 10)
        self.assertEqual(self.s.flow.counts["conflict"], 0)

    def test_two_vehicles(self):
        self.simulate(3)
        self.assertEqual(set(self.s.flow.vehicles), {"ABC123", "DWA12A"})
        self.assertEqual(self.s.flow.counts["confirmed"], 2)

    def test_time_and_unreadable(self):
        for i, status in [(4, "expired"), (5, "confirmed"), (6, "ignored"), (7, "ignored")]:
            self.assertEqual(self.simulate(i)["status"], status)

    def test_require_both(self):
        self.map["locations"]["port1_inne"]["confirm"] = 2
        self.s.reset()
        self.s.advance()
        self.s.advance()
        self.assertEqual(self.s.latest["status"], "pending")
        self.assertEqual(self.s.latest["position"], "port1_ute")
        self.s.advance()
        self.assertEqual(self.s.latest["status"], "confirmed")
        self.assertEqual(self.s.latest["cameras"], ["cam05", "cam06"])

    def test_two_witness_timeout(self):
        self.map["locations"]["port1_inne"]["confirm"] = 2
        self.s.reset()
        self.s.advance()
        self.s.advance()
        self.assertEqual(self.s.flow.expire(self.s.start + 31)[0]["status"], "expired")
        self.assertEqual(self.s.flow.vehicles["ABC123"].place, "port1_ute")

    def test_twenty_cameras(self):
        for i in range(10, 21):
            self.map["cameras"][f"cam{i}"] = {"zones": {"floor": "hall"}}
        flow = Flow(self.map)
        self.assertEqual(len(flow.map.cameras), 20)
        msg = scenarios.packet((1, 20), 0, 100)
        msg["after"]["current_zones"] = ["floor"]
        self.assertEqual(flow.feed("events", msg, 101)["position"], "hall")

    def test_separate_lpr_by_camera(self):
        f = self.s.flow
        msg = scenarios.packet((0, 2, ""), 0, 100)
        self.assertIsNone(f.feed("events", msg, 100))
        lpr = dict(camera="cam01", id=msg["after"]["id"], type="lpr", timestamp=101,
                   plate="ABC123", score=.99)
        self.assertIsNone(f.feed("tracked_object_update", lpr, 101))
        lpr["camera"] = "cam02"
        self.assertEqual(f.feed("tracked_object_update", lpr, 101)["position"], "port1_ute")
        self.assertIsNone(f.feed("tracked_object_update", lpr, 101))

    def test_cannot_inject_demo_into_live(self):
        site = Session(self.map, False, self.events.append)
        site.advance(True)
        self.assertEqual(self.events, [])

    def test_invalid_map(self):
        self.map["routes"].append(["bad", "grind", 1, 10])
        with self.assertRaises(ValueError):
            Flow(self.map)

    def test_simultaneous_zones(self):
        self.map["cameras"]["cam02"]["zones"]["second"] = "gard"
        msg = scenarios.packet((0, 2), 0, 100)
        msg["after"]["current_zones"].append("second")
        self.assertIsNone(Flow(self.map).feed("events", msg, now=100))

    def test_duplicate_and_time_bounds(self):
        f = self.s.flow
        msg = scenarios.packet((0, 2), 0, 100)
        self.assertIsNone(f.feed("events", msg, 500))
        self.assertIsNone(f.feed("events", msg, 50))
        self.assertIsNotNone(f.feed("events", msg, 100))
        self.assertIsNone(f.feed("events", msg, 100))
        self.assertEqual(f.observe("ABC123", "cam05", "port1_inne", 100.1)["reason"], "too_fast")

    def test_custom_map_and_route(self):
        cfg = {"locations": {"a": {"area": "yard"}, "b": {"area": "hall"}},
               "cameras": {"one": {"zones": {"front": "a"}}, "two": {"zones": {"rear": "b"}}},
               "routes": [["a", "b", 1, 25]],
               "simulation": [[0, "one", "front", "ABC123"], [5, "two", "rear", "ABC123"]]}
        s = Session(cfg, True, self.events.append)
        s.scenario = "Egen sekvens"
        s.advance(True)
        self.assertEqual(s.latest["position"], "b")
        self.assertEqual(s.flow.counts["confirmed"], 1)
