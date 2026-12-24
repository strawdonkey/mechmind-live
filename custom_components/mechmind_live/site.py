"""HA lifecycle for a standalone simulator or an MQTT-backed site."""
from datetime import timedelta
import json
from time import time

from homeassistant.components import mqtt
from homeassistant.core import callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.event import async_track_time_interval

from .runtime import Session
from .scenarios import workshop


async def reload_entry(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def setup_site(hass, entry):
    demo = entry.data["mode"] == "demo"
    prefix = entry.data.get("prefix", "")
    is_test = demo or prefix.split("/")[0] == "mechmind_test"
    event = "mechmind_live_test_flow" if is_test else "mechmind_live_flow"

    @callback
    def notify(result):
        detail = {**result, "entry_id": entry.entry_id, "simulated": is_test}
        if not demo and not entry.data.get("include_plate"):
            detail.pop("plate", None)
        hass.bus.async_fire(event, detail)

    entry.runtime_data = state = Session(entry.options.get("layout", workshop()), demo, notify)
    entry.async_on_unload(entry.add_update_listener(reload_entry))
    # New sites stay disconnected until an administrator saves a map.
    if not demo and (not entry.data.get("await_layout") or "layout" in entry.options):
        if not await mqtt.async_wait_for_mqtt_client(hass):
            raise ConfigEntryNotReady("Configure MQTT first")

        @callback
        def receive(msg):
            if msg.retain or not msg.payload or len(msg.payload) > 262144:
                return
            try:
                payload = json.loads(msg.payload)
            except (ValueError, RecursionError):
                return
            state.record(state.flow.feed(msg.topic.rsplit("/", 1)[-1], payload))

        @callback
        def cleanup(now):
            for result in state.flow.expire(time()):
                state.record(result)

        for channel in ("events", "tracked_object_update"):
            entry.async_on_unload(await mqtt.async_subscribe(
                hass, f"{prefix}/{channel}", receive, encoding=None))
        entry.async_on_unload(async_track_time_interval(hass, cleanup, timedelta(seconds=5)))
    platforms = ["sensor", "select", "button"] if demo else ["sensor"]
    await hass.config_entries.async_forward_entry_setups(entry, platforms)
    return True
