"""MechMind Live. Only consumes local MQTT messages."""

from datetime import timedelta
import json

from homeassistant.components import mqtt
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.event import async_track_time_interval

from .tracker import Tracker

DOMAIN = "mechmind_live"
PASSAGE = "mechmind_live_passage"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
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
        hass.bus.async_fire(PASSAGE, {**result, "entry_id": entry.entry_id})

    @callback
    def clean(_now):
        tracker.expire()

    for channel in ("events", "tracked_object_update"):
        entry.async_on_unload(await mqtt.async_subscribe(
            hass, f"{cfg['prefix']}/{channel}", receive, encoding=None
        ))
    entry.async_on_unload(async_track_time_interval(hass, clean, timedelta(minutes=1)))
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor"])


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_unload_platforms_or_raise(entry, ["sensor"])
