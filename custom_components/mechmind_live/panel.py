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
        connection.send_error(msg["id"], "offline", "Svar saknas. Läs in igen och kontrollera MQTT och worker 0.12.0.")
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


async def register(hass):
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
        module_url="/mechmind_live_assets/bootstrap.js?v=0120", require_admin=True, embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-workshop", webcomponent_name="mechmind-workshop-8",
        sidebar_title="MechMind · Verkstad", sidebar_icon="mdi:garage-variant",
        module_url="/mechmind_live_assets/bootstrap.js?v=0120", require_admin=True,
        embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-regler", webcomponent_name="mechmind-rules-8",
        module_url="/mechmind_live_assets/bootstrap.js?v=0120", require_admin=True,
        embed_iframe=False,
    )
