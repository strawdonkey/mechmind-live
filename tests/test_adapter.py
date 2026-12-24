"""Contract tests with in-memory HA doubles. No live broker needed."""
import importlib.util
import json
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace
import unittest
from unittest.mock import AsyncMock, Mock, patch

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "custom_components/mechmind_live"


class TestAdapter(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.listeners = {}
        self.subscribers = {}
        self.events = []
        self.cleanup = []

        async def subscribe(hass, topic, cb, encoding):
            self.subscribers[topic] = cb
            return lambda: self.subscribers.pop(topic)

        def fire(name, data):
            self.events.append((name, data))
            if name in self.listeners:
                self.listeners[name](SimpleNamespace(data=data))

        def listen(name, cb):
            self.listeners[name] = cb
            return lambda: self.listeners.pop(name)

        cleanup = self.cleanup

        class Sensor:
            async def async_added_to_hass(self):
                pass

            def async_on_remove(self, remove):
                cleanup.append(remove)

            def async_write_ha_state(self):
                pass

        modules = {s: ModuleType(s) for s in (
            "homeassistant", "homeassistant.components", "homeassistant.components.sensor",
            "homeassistant.config_entries", "homeassistant.core", "homeassistant.exceptions",
            "homeassistant.helpers", "homeassistant.helpers.event",
        )}
        modules["homeassistant.components"].mqtt = SimpleNamespace(
            async_wait_for_mqtt_client=AsyncMock(return_value=True), async_subscribe=subscribe
        )
        modules["homeassistant.components.sensor"].SensorEntity = Sensor
        modules["homeassistant.config_entries"].ConfigEntry = object
        modules["homeassistant.core"].HomeAssistant = object
        modules["homeassistant.core"].callback = lambda f: f
        modules["homeassistant.exceptions"].ConfigEntryNotReady = RuntimeError
        modules["homeassistant.helpers.event"].async_track_time_interval = lambda *a: lambda: None
        with patch.dict(sys.modules, modules):
            spec = importlib.util.spec_from_file_location("test_mm", PACKAGE / "__init__.py")
            self.app = importlib.util.module_from_spec(spec)
            sys.modules["test_mm"] = self.app
            spec.loader.exec_module(self.app)
            self.sensor = importlib.import_module("test_mm.sensor")

        self.hass = SimpleNamespace(
            bus=SimpleNamespace(async_fire=fire, async_listen=listen),
            config_entries=SimpleNamespace(async_forward_entry_setups=AsyncMock(),
                                           async_unload_platforms=AsyncMock(return_value=True))
        )
        self.entry = SimpleNamespace(entry_id="test", async_on_unload=cleanup.append, data={
            "prefix": "mechmind_test/pilot01", "camera": "demo_gate",
            "outside": "gate_outside", "inside": "gate_inside",
        })

    async def start(self):
        self.assertIs(await self.app.async_setup_entry(self.hass, self.entry), True)
        sensors = []
        await self.sensor.async_setup_entry(self.hass, self.entry, sensors.extend)
        self.entity = sensors[0]
        self.entity.hass = self.hass
        await self.entity.async_added_to_hass()

    def replay(self, retain=False):
        topic = self.entry.data["prefix"] + "/events"
        for idx, (key, zone) in enumerate((
            ("in", "outside"), ("in", "inside"), ("in", "inside"),
            ("out", "inside"), ("out", "outside"), ("stop", "outside")
        )):
            payload = json.dumps({"type": "update", "after": {
                "id": key, "camera": "demo_gate", "frame_time": idx+1,
                "label": "car", "current_zones": ["gate_" + zone],
                "recognized_license_plate": "ABC123", "recognized_license_plate_score": 0.97,
            }}).encode()
            self.subscribers[topic](SimpleNamespace(topic=topic, payload=payload, retain=retain))

    async def test_test_channel_is_separate_and_anonymous_by_default(self):
        await self.start()
        self.replay(retain=True)
        self.assertFalse(self.events)
        self.replay()
        self.assertEqual(len(self.events), 2)
        for name, data in self.events:
            self.assertEqual(name, "mechmind_live_test_passage")
            self.assertTrue(data["simulated"])
            self.assertNotIn("plate", data)
        self.assertEqual(self.entity._attr_extra_state_attributes, {"in_count": 1, "out_count": 1})
        self.assertIn("TEST", self.entity._attr_name)
        self.assertIs(await self.app.async_unload_entry(self.hass, self.entry), True)
        for cb in self.cleanup:
            cb()
        self.assertFalse(self.subscribers)
        self.assertFalse(self.listeners)

    async def test_normal_channel_and_plate_opt_in(self):
        self.entry.data.update(prefix="frigate", include_plate=True)
        await self.start()
        self.replay()
        self.assertEqual(len(self.events), 2)
        for name, data in self.events:
            self.assertEqual(name, "mechmind_live_passage")
            self.assertFalse(data["simulated"])
            self.assertEqual(data["plate"], "ABC123")
        self.hass.config_entries.async_unload_platforms_or_raise = AsyncMock()
        self.assertIs(await self.app.async_unload_entry(self.hass, self.entry), True)
        self.hass.config_entries.async_unload_platforms_or_raise.assert_awaited_once()
