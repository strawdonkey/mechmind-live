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


async def register(hass):
    hass.data["mechmind_live.workshop"] = Store(hass, 1, "mechmind_live.workshop", private=True)
    websocket_api.async_register_command(hass, workshop)
    await hass.http.async_register_static_paths([
        StaticPathConfig(URL, str(Path(__file__).with_name("editor.js")), False),
        StaticPathConfig("/mechmind_live_assets/workshop.js", str(Path(__file__).with_name("workshop.js")), False),
    ])
    websocket_api.async_register_command(hass, maps)
    websocket_api.async_register_command(hass, draft)
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-live", webcomponent_name="mechmind-flow-editor",
        sidebar_title="MechMind · Flöden", sidebar_icon="mdi:map-marker-path",
        module_url=f"{URL}?v=0.3.0", require_admin=True, embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-workshop", webcomponent_name="mechmind-workshop",
        sidebar_title="MechMind · Verkstad", sidebar_icon="mdi:garage-variant",
        module_url="/mechmind_live_assets/workshop.js?v=0.4.0", require_admin=True,
        embed_iframe=False,
    )
