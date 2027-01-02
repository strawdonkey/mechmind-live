"""MechMind Live. Only consumes local MQTT messages."""

from datetime import timedelta
import json

from homeassistant.components import mqtt
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.event import async_track_time_interval

from .tracker import Tracker
from .site import setup_site

DOMAIN = "mechmind_live"
PASSAGE = "mechmind_live_passage"
TEST_PASSAGE = "mechmind_live_test_passage"


def event_name(prefix: str) -> str:
    """Keep simulated messages out of normal HA passage automations."""
    return TEST_PASSAGE if prefix.split("/")[0] == "mechmind_test" else PASSAGE


async def async_setup(hass, config):
    """Register the panel once, independently of entry reloads."""
    from .panel import register

    await register(hass)
    from .voice import setup_voice
    await setup_voice(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if entry.data.get("mode") in ("site", "demo"):
        ready = await setup_site(hass, entry)
        if ready and not hass.data.get("mechmind_live.voice_owner"):
            hass.data["mechmind_live.voice_owner"] = entry.entry_id
            entry.async_on_unload(lambda: hass.data.pop("mechmind_live.voice_owner", None))
            await hass.config_entries.async_forward_entry_setups(entry, ["stt", "conversation"])
        return ready
    if not await mqtt.async_wait_for_mqtt_client(hass):
        raise ConfigEntryNotReady("Configure MQTT first")
    cfg = entry.data
    tracker = Tracker(cfg["camera"], cfg["outside"], cfg["inside"])
    entry.runtime_data = tracker

    @callback
    def receive(msg):
        if msg.retain or not msg.payload or len(msg.payload) > 262144:
            return
        try:
            payload = json.loads(msg.payload)
        except (ValueError, RecursionError):
            return
        result = tracker.feed(msg.topic.rsplit("/", 1)[-1], payload)
        if result is None:
            return
        if not cfg.get("include_plate", False):
            result.pop("plate")
        name = event_name(cfg["prefix"])
        hass.bus.async_fire(name, {
            **result, "entry_id": entry.entry_id, "simulated": name == TEST_PASSAGE
        })

    @callback
    def clean(_now):
        tracker.expire()

    for channel in ("events", "tracked_object_update"):
        entry.async_on_unload(await mqtt.async_subscribe(
            hass, f"{cfg['prefix']}/{channel}", receive, encoding=None
        ))
    entry.async_on_unload(async_track_time_interval(hass, clean, timedelta(minutes=1)))
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor"])
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    entries = hass.config_entries
    platforms = ["sensor", "select", "button"] if entry.data.get("mode") == "demo" else ["sensor"]
    if hass.data.get("mechmind_live.voice_owner") == entry.entry_id:
        platforms.extend(["stt", "conversation"])
    if hasattr(entries, "async_unload_platforms_or_raise"):
        await entries.async_unload_platforms_or_raise(entry, platforms)
        return True
    return await entries.async_unload_platforms(entry, platforms)
