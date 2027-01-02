"""HA-independent presence validation and dry-run tests."""
import ast
from pathlib import Path
import unittest

PANEL = (Path(__file__).resolve().parents[1] / "custom_components" / "mechmind_live" / "panel.py").read_text()
functions = [node for node in ast.parse(PANEL).body if isinstance(node, ast.FunctionDef)
             and node.name in ("clean_presence", "simulate_presence")]
namespace = {}
exec(compile(ast.Module(body=functions, type_ignores=[]), "presence", "exec"), namespace)
simulate = namespace["simulate_presence"]
clean = namespace["clean_presence"]


class Presence(unittest.TestCase):
    def setUp(self):
        self.phone = {"name": "Demo", "entity": "device_tracker.test", "plate": "TEST001"}
        self.ap = {"mac": "02-00-00-00-00-01", "area": "Bay"}
        self.d = {"window": 5, "phones": [self.phone], "aps": [self.ap]}
        self.allowed = {"device_tracker.test", "device_tracker.example"}

    def test_selective_storage(self):
        d = clean(dict(self.d, history=["x"], phones=[dict(self.phone, notes="ignored")]), self.allowed)
        self.assertEqual(d["aps"][0]["mac"], "02:00:00:00:00:01")
        self.assertEqual(d["phones"], [self.phone])
        self.assertNotIn("history", d)
        self.assertEqual(clean(dict(self.d, phones=[], aps=[]), self.allowed)["phones"], [])

    def test_invalid_assignments(self):
        for changes in (dict(aps=[self.ap]*2), dict(phones=[self.phone]*2),
                        dict(phones=[self.phone, dict(self.phone, entity="device_tracker.example")]),
                        dict(phones=[dict(self.phone, name=" ")]), dict(aps=[dict(self.ap,mac="bad")]),
                        dict(phones=[dict(self.phone,entity="sensor.x")]),dict(phones=[1]),
                        dict(window=True),dict(window=31),dict(window=0)):
            with self.assertRaises(ValueError):
                clean(dict(self.d, **changes), self.allowed)

    def test_demo_signals(self):
        for kind in ["arrive", "leave", "drive"]:
            self.assertEqual(simulate(kind, 5, 5, True)["result"], kind)
            self.assertEqual(simulate(kind, 6, 5, True)["result"], "weak")
        self.assertEqual(simulate("drive", 2, 5, False)["result"], "weak")
        self.assertEqual(simulate("drive", 2, 5, True)["trace"], ["bayOut","roam","carOut","wifiOff"])
        for kind, minutes in [("invalid", 1),("drive",0),("drive",61)]:
            with self.assertRaises(ValueError):
                simulate(kind,minutes,5,True)

    def test_admin_only(self):
        handler = PANEL.split('"mechmind_live/presence"',1)[1].split('async def register',1)[0]
        self.assertIn('@websocket_api.require_admin', handler)
        self.assertIn('wifi26_choices(hass,registry,',handler)
        self.assertIn("e.platform!='unifi'",handler)
        self.assertIn("wifi[phone['entity']]['status']!='active'",handler)
        self.assertIn('@websocket_api.require_admin',PANEL.split('"mechmind_live/wifi26"',1)[1].split('async def wifi26(',1)[0])
        self.assertIn('msg.get("rev") != data["rev"]',handler)
        for keyword in ('async_publish','async_fire','mqtt','async_call('):
            self.assertNotIn(keyword,handler)
