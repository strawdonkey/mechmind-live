"""Admin-only local panel for simulator and site configuration."""
from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import callback

from homeassistant.helpers.storage import Store
from .installation import compose, profile
from .editor import check, describe, editable, preview

URL = "/mechmind_live_assets/editor.js"


@websocket_api.websocket_command({vol.Required("type"): "mechmind_live/maps"})
@websocket_api.require_admin
@callback
def maps(hass, connection, msg):
    connection.send_result(msg["id"], [
        describe(e) for e in hass.config_entries.async_entries("mechmind_live")
        if editable(e) and e.disabled_by is None
    ])


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/draft",
    vol.Required("entry_id"): str,
    vol.Required("revision"): str,
    vol.Required("layout"): dict,
    vol.Required("action"): vol.In(["preview", "save"]),
})
@websocket_api.require_admin
@callback
def draft(hass, connection, msg):
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    layout = msg["layout"]
    try:
        check(entry, msg["revision"], layout)
    except ValueError as exc:
        connection.send_error(msg["id"], "invalid_layout", str(exc))
        return
    if msg["action"] == "preview":
        connection.send_result(msg["id"], preview(layout))
        return
    if entry.options.get("layout") != layout:
        hass.config_entries.async_update_entry(entry, options={**entry.options, "layout": layout})
    connection.send_result(msg["id"], describe(entry))


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/workshop",
    vol.Required("action"): vol.In(["read", "save"]),
    vol.Optional("fields"): dict,
})
@websocket_api.require_admin
@websocket_api.async_response
async def workshop(hass, connection, msg):
    store = hass.data["mechmind_live.workshop"]
    try:
        if msg["action"] == "read":
            saved = await store.async_load()
            connection.send_result(msg["id"], {"fields": saved or {}})
            return
        data = await hass.async_add_executor_job(
            profile, msg.get("fields", {}), hass.config.time_zone
        )
        previous = await store.async_load()
        if previous and {**previous, "revision": data["revision"]} == data and previous.get("revision"):
            data["revision"] = previous["revision"]
        stack = await hass.async_add_executor_job(compose, data)
        await store.async_save(data)
        connection.send_result(msg["id"], {"fields": data, "stack": stack})
    except ValueError as exc:
        connection.send_error(msg["id"], "invalid_profile", str(exc))


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/rules",
    vol.Required("action"): vol.In(["read", "preview", "save"]),
    vol.Optional("rules"): dict,
    vol.Optional("example"): dict,
    vol.Optional("rev"): int,
})
@websocket_api.require_admin
@websocket_api.async_response
async def rules(hass, connection, msg):
    """Ask the local worker to read, evaluate or commit a bounded policy."""
    import asyncio
    import json
    import secrets
    from homeassistant.components import mqtt

    base = "mechmind/live/workshop/v1"
    nonce = secrets.token_hex(12)
    packet = {key: msg[key] for key in ("action", "rules", "rev", "example") if key in msg}
    packet["nonce"] = nonce
    profile_data = await hass.data["mechmind_live.workshop"].async_load()
    if not profile_data or not profile_data.get("revision"):
        connection.send_error(msg["id"], "no_profile", "Skapa först en profil under Verkstad.")
        return
    packet["revision"] = profile_data["revision"]
    wire = json.dumps(packet, ensure_ascii=False)
    if len(wire.encode()) > 2200:
        connection.send_error(msg["id"], "invalid", "För stora indata.")
        return
    done = asyncio.get_running_loop().create_future()

    @callback
    def receive(message):
        if done.done() or message.retain or len(message.payload) > 131072:
            return
        try:
            part, total, raw = json.loads(message.payload)
            if part == 0 and total == 1:
                result = json.loads(raw)
                if isinstance(result, dict):
                    done.set_result(result)
        except (ValueError, TypeError):
            return

    unsubscribe = None
    try:
        async with asyncio.timeout(12):
            unsubscribe = await mqtt.async_subscribe(hass, f"{base}/media/reply/{nonce}", receive, qos=1)
            await mqtt.async_publish(hass, f"{base}/rules/request", wire, qos=0, retain=False)
            result = await done
        connection.send_result(msg["id"], result)
    except Exception:
        connection.send_error(msg["id"], "offline", "Svar saknas. Läs in igen och kontrollera MQTT och worker 0.17.0.")
    finally:
        if unsubscribe is not None:
            unsubscribe()


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/simulator",
    vol.Required("entry_id"): str,
    vol.Required("action"): vol.In(["read", "select", "reset", "step", "run"]),
    vol.Optional("scenario"): str,
})
@websocket_api.require_admin
@callback
def simulator(hass, connection, msg):
    """Expose the same isolated demo session as the HA simulator controls."""
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if (not entry or not editable(entry) or entry.data.get("mode") != "demo"
            or entry.disabled_by is not None or not getattr(entry, "runtime_data", None)
            or not entry.runtime_data.simulation):
        connection.send_error(msg["id"], "missing", "Simulatorn är inte tillgänglig.")
        return
    session = entry.runtime_data
    action = msg["action"]
    if action == "select":
        name = msg.get("scenario")
        if name not in session.scenarios:
            connection.send_error(msg["id"], "missing", "Okänt scenario.")
            return
        session.scenario = name
        session.reset()
    elif action == "reset":
        session.reset()
    elif action in ("step", "run"):
        session.advance(all_steps=action == "run")
    connection.send_result(msg["id"], {
        "scenario": session.scenario, "choices": list(session.scenarios),
        "step": session.step, "total": len(session.scenarios[session.scenario]),
        "counts": dict(session.flow.counts), "history": list(session.history),
        "positions": {key: item.place for key, item in session.flow.vehicles.items()},
    })


# Admin-only configuration. No phone history, credentials or inferred trips are stored.
PRESENCE_KEY = "mechmind_live.presence"


# 0.17.0: HA-private radio transitions. No phone data goes to MQTT or the worker.
JOURNAL16 = PRESENCE_KEY + ".journal"
MAX_AGE16 = 72 * 3600


def radio16(state):
    import re
    if not state or state.attributes.get("restored"):
        return None
    if state.state == "not_home":
        return ""
    if state.state != "home":
        return None
    mac = str(state.attributes.get("ap_mac", "")).lower().replace("-", ":")
    return mac if re.fullmatch(r"(?:[a-f0-9]{2}:){5}[a-f0-9]{2}", mac) else None


def transition16(before, after):
    a, b = radio16(before), radio16(after)
    if a is None or b is None or a == b:
        return None
    return (a, b)


class RadioJournal:
    """Track only explicitly enabled device trackers. No initial or restored state event."""
    def __init__(self, hass):
        self.hass = hass
        self.store = Store(hass, 1, JOURNAL16, private=True)
        self.rows = []
        self.off = None
        self.targets = {}

    async def start(self, config):
        from datetime import timedelta
        from homeassistant.helpers.event import async_track_time_interval
        self.rows = (await self.store.async_load() or {}).get("rows", [])
        self.trim()
        self.configure(config)
        async_track_time_interval(self.hass, self.trim, timedelta(minutes=10))

    @callback
    def trim(self, *_):
        import time
        cutoff = time.time() - MAX_AGE16
        recent = [row for row in self.rows if row["ts"] >= cutoff][-500:]
        if len(recent) != len(self.rows):
            self.rows = recent
            self.flush()

    @callback
    def flush(self):
        self.store.async_delay_save(lambda: {"rows": list(self.rows)}, 2)

    @callback
    def configure(self, config):
        from homeassistant.helpers.event import async_track_state_change_event
        if self.off:
            self.off()
            self.off = None
        self.targets = {p["entity"]: p["binding"] for p in config.get("phones", [])
                        if p.get("record") and p.get("binding")}
        if self.targets:
            self.off = async_track_state_change_event(self.hass, list(self.targets), self.changed)

    @callback
    def changed(self, event):
        from homeassistant.helpers import entity_registry as er
        if not self.hass.is_running:
            return
        entity = event.data["entity_id"]
        entry = er.async_get(self.hass).async_get(entity)
        if not entry or entry.platform != "unifi" or self.targets.get(entity) != entry.id:
            return
        move = transition16(event.data.get("old_state"), event.data.get("new_state"))
        if not move:
            return
        ts = event.time_fired.timestamp()
        row = dict(ts=ts, binding=entry.id, src=move[0], dst=move[1])
        if row in self.rows[-10:]:
            return
        self.rows.append(row)
        self.trim()
        self.flush()

    @callback
    def history(self, config):
        self.trim()
        names = {p["binding"]: p["entity"] for p in config.get("phones", [])
                 if p.get("binding") and self.targets.get(p["entity"]) == p["binding"]}
        return [dict(ts=r["ts"], entity=names[r["binding"]], src=r["src"], dst=r["dst"])
                for r in reversed(self.rows) if r["binding"] in names]


def clean_presence(data, allowed):
    import re

    def label(value):
        if not isinstance(value, str) or not 1 <= len(value.strip()) <= 60 or not value.isprintable():
            raise ValueError
        return value.strip()

    def rows(name, limit):
        items = data.get(name)
        if not isinstance(items, list) or len(items) > limit or any(not isinstance(i, dict) for i in items):
            raise ValueError
        return items

    window = data.get("window")
    if type(window) is not int or not 1 <= window <= 30:
        raise ValueError
    aps, phones, cars = {}, {}, set()
    for row in rows("aps", 128):
        mac = label(row.get("mac")).lower().replace("-", ":")
        if not re.fullmatch(r"(?:[a-f0-9]{2}:){5}[a-f0-9]{2}", mac) or mac in aps:
            raise ValueError
        aps[mac] = dict(mac=mac, area=label(row.get("area")))
    for row in rows("phones", 60):
        entity = row.get("entity")
        if not isinstance(entity, str) or entity not in allowed or entity in phones:
            raise ValueError
        plate = row.get("plate", "")
        if not isinstance(plate, str) or not re.fullmatch("[A-Z0-9]{0,16}", plate):
            raise ValueError
        if plate and plate in cars:
            raise ValueError
        cars.add(plate)
        phones[entity] = dict(entity=entity, name=label(row.get("name")), plate=plate)
    return dict(window=window, phones=list(phones.values()), aps=list(aps.values()))


def simulate_presence(kind, minutes, window, assigned):
    """Virtual signals only. Never dispatch actions or consume live state."""
    if type(minutes) is not int or not 1 <= minutes <= 60:
        raise ValueError
    events = {
        "arrive": ["carIn", "wifiOn"],
        "leave": ["carOut", "wifiOff"],
        "drive": ["bayOut", "roam", "carOut", "wifiOff"],
    }
    if kind not in events:
        raise ValueError
    trace = events[kind]
    result = kind if minutes <= window and (kind != "drive" or assigned is True) else "weak"
    return {"result": result, "trace": trace}


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/presence",
    vol.Required("action"): vol.In(["read", "save", "simulate", "history"]),
    vol.Optional("fields"): dict,
    vol.Optional("rev"): int,
    vol.Optional("kind"): str,
    vol.Optional("minutes"): int,
    vol.Optional("assigned"): bool,
})
@websocket_api.require_admin
@websocket_api.async_response
async def presence(hass, connection, msg):
    from homeassistant.helpers import entity_registry as er

    store, lock = hass.data[PRESENCE_KEY]
    async with lock:
        data = await store.async_load() or {"rev": 0, "window": 5, "phones": [], "aps": []}
        try:
            journal = hass.data[JOURNAL16]
            if msg["action"] == "history":
                connection.send_result(msg["id"], {"rev": data["rev"], "events": journal.history(data)})
                return
            if msg["action"] == "simulate":
                result = simulate_presence(msg.get("kind"), msg.get("minutes"), data["window"], msg.get("assigned"))
                connection.send_result(msg["id"], result)
                return
            registry = er.async_get(hass)
            choices = sorted(entry.entity_id for entry in registry.entities.values()
                             if entry.platform == "unifi" and entry.entity_id.startswith("device_tracker.")
                             and entry.disabled_by is None and hass.states.get(entry.entity_id) is not None
                             and hass.states.get(entry.entity_id).attributes.get("source_type") == "router")
            if msg["action"] == "save":
                if msg.get("rev") != data["rev"]:
                    connection.send_error(msg["id"], "stale", "Reload")
                    return
                saved = clean_presence(msg.get("fields", {}), choices)
                for phone, fields in zip(saved["phones"], msg["fields"]["phones"], strict=True):
                    if fields.get("record") is True:
                        phone["record"] = True
                        phone["binding"] = registry.async_get(phone["entity"]).id
                data = dict(saved, rev=data["rev"] + 1)
                await store.async_save(data)
                journal.configure(data)
            public = dict(data, choices=choices)
            public["phones"] = [{k: v for k, v in p.items() if k != "binding"} for p in data["phones"]]
            connection.send_result(msg["id"], public)
        except ValueError:
            connection.send_error(msg["id"], "invalid", "Check entries")


DEVICES17 = "mechmind_live.devices17"


def change_devices17(data, person, devices, choices):
    import re
    if not re.fullmatch("[0-9a-f]{32}", person) or len(devices)>32:
        raise ValueError
    links = data["links"].copy()
    old = links.pop(person, [])
    allowed = set(choices) | {item["entity"] for item in old}
    taken = {item["entity"] for items in links.values() for item in items if item["entity"]}
    rows = []
    for item in devices:
        if not isinstance(item, dict):
            raise ValueError
        name, entity = item.get("label"), item.get("entity", "")
        if not isinstance(name, str) or not name.strip() or len(name)>60 or not name.isprintable():
            raise ValueError
        if not isinstance(entity, str) or entity and (entity not in allowed or entity in taken):
            raise ValueError
        if entity:
            taken.add(entity)
        rows.append({"label": name.strip(), "entity": entity})
    if rows:
        links[person] = rows
    return {"rev": data["rev"]+1, "links": links}


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/devices17",
    vol.Required("action"): vol.In(["read", "save"]),
    vol.Optional("rev"): int,
    vol.Optional("person"): str,
    vol.Optional("devices"): list,
})
@websocket_api.require_admin
@websocket_api.async_response
async def devices17(hass, connection, msg):
    from homeassistant.helpers import entity_registry as er
    store, lock = hass.data[DEVICES17]
    async with lock:
        data = await store.async_load() or {"rev": 0, "links": {}}
        choices = sorted(entry.entity_id for entry in er.async_get(hass).entities.values()
                         if entry.platform == "unifi" and entry.entity_id.startswith("device_tracker.")
                         and entry.disabled_by is None and hass.states.get(entry.entity_id) is not None)
        if msg["action"] == "save":
            if msg.get("rev") != data["rev"]:
                connection.send_result(msg["id"], {"error":"v122stale"})
                return
            try:
                data = change_devices17(data, msg.get("person", ""), msg["devices"], choices)
            except (KeyError, ValueError):
                connection.send_result(msg["id"], {"error":"p17invalid"})
                return
            await store.async_save(data)
        connection.send_result(msg["id"], dict(data, choices=choices, saved=msg["action"]=="save"))


async def register(hass):
    import asyncio
    hass.data[PRESENCE_KEY] = (Store(hass, 1, PRESENCE_KEY, private=True), asyncio.Lock())
    hass.data[JOURNAL16] = RadioJournal(hass)
    await hass.data[JOURNAL16].start(await hass.data[PRESENCE_KEY][0].async_load() or {})
    hass.data[DEVICES17] = (Store(hass, 1, DEVICES17, private=True), asyncio.Lock())
    websocket_api.async_register_command(hass, devices17)
    websocket_api.async_register_command(hass, presence)
    websocket_api.async_register_command(hass, simulator)
    websocket_api.async_register_command(hass, rules)
    hass.data["mechmind_live.workshop"] = Store(hass, 1, "mechmind_live.workshop", private=True)
    websocket_api.async_register_command(hass, workshop)
    await hass.http.async_register_static_paths([
        StaticPathConfig("/mechmind_live_assets/languages", str(Path(__file__).parent / "frontend" / "translations"), False),
        StaticPathConfig("/mechmind_live_assets/bootstrap.js", str(Path(__file__).with_name("bootstrap.js")), False),
        StaticPathConfig("/mechmind_live_assets/rules.js", str(Path(__file__).with_name("rules.js")), False),
        StaticPathConfig(URL, str(Path(__file__).with_name("editor.js")), False),
        StaticPathConfig("/mechmind_live_assets/workshop.js", str(Path(__file__).with_name("workshop.js")), False),
    ])
    websocket_api.async_register_command(hass, maps)
    websocket_api.async_register_command(hass, draft)
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-live", webcomponent_name="mechmind-admin-8",
        sidebar_title="MechMind · Admin", sidebar_icon="mdi:tune-variant",
        module_url="/mechmind_live_assets/bootstrap.js?v=0170", require_admin=True, embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-workshop", webcomponent_name="mechmind-workshop-8",
        sidebar_title="MechMind · Verkstad", sidebar_icon="mdi:garage-variant",
        module_url="/mechmind_live_assets/bootstrap.js?v=0170", require_admin=True,
        embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-regler", webcomponent_name="mechmind-rules-8",
        module_url="/mechmind_live_assets/bootstrap.js?v=0170", require_admin=True,
        embed_iframe=False,
    )
