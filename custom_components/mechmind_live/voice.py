"""HA-only workshop pilot. Never send the stored Voice password to a client."""
import asyncio
import base64
import ipaddress
import json
from pathlib import Path
import re
import ssl
import time

import aiohttp
from aiohttp import web
import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

KEY = "mechmind_live.voice"
LIMIT = 25 * 1024 * 1024


class VoiceError(Exception):
    pass


def prepare(raw):
    data = json.loads(raw)
    host = ipaddress.IPv4Address(data["ip"])
    if not host.is_private or host.is_loopback or host.is_link_local or host.is_unspecified or host.is_reserved:
        raise ValueError
    ca = data["ca"]
    pwd = data["password"]
    if not isinstance(pwd, str) or not 16 <= len(pwd) <= 256:
        raise ValueError
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    context.load_verify_locations(cadata=ca)
    auth = base64.b64encode(("voice:" + pwd).encode()).decode()
    return f"https://{host}:7443/api/", context, {"Authorization": "Basic "+auth, "X-MechMind-Voice":"1"}


def report(states, day, question):
    q = question.lower()
    if re.search(r"igår|i går|vecka|imorgon|i morgon|förrgår|vilka|regnummer|klockan|senaste|kvar|[0-9]", q):
        return "Jag kan summera dagens passager. Se fordonsloggen för andra datum och enskilda fordon."
    total = states.get("sensor.mm_live_total")
    if not total or total.state in ("unavailable","unknown"):
        return "Fordonsloggen är otillgänglig. Antalet är okänt."
    for k in ("enter", "leave"):
        s = states.get("sensor.mm_live_"+k)
        if not s or not s.state.isdecimal():
            return "In- eller uträkningen saknas. Kontrollera fordonsloggen."
    a,b = (int(states.get("sensor.mm_live_"+k).state) for k in ("enter","leave"))
    days = total.attributes.get("days") or []
    row = next((r for r in days if isinstance(r,dict) and r.get("date")==day), None)
    if row and (str(row.get("enter")),str(row.get("leave"))) != (str(a),str(b)):
        return "Dagens räknare och historik skiljer sig. Kontrollera fordonsloggen."
    if not row and (a or b) and days:
        return "Dagens datum saknas i historiken. Kontrollera fordonsloggen."
    return f"Idag {day} visar fordonsloggen {a} in och {b} ut. Det är passager, inte unika fordon."


def today(hass, question):
    return report(hass.states, dt_util.now().date().isoformat(), question)


class Bridge:
    def __init__(self, hass):
        self.hass = hass
        self.store = Store(hass, 1, KEY, private=True)
        self.target = None
        self.inbox = {}

    async def connect(self, raw):
        try:
            return await self.hass.async_add_executor_job(prepare, raw)
        except (ValueError, KeyError, TypeError, OSError):
            raise VoiceError("Kontrollera anslutningsraden från AI-servern.") from None

    async def call(self, operation, data=None, target=None):
        target = target or self.target
        if not target:
            raise VoiceError("Anslut Voice under MechMind Admin → Inställningar och anslutningar.")
        url, tls, headers = target
        if isinstance(data, dict):
            data = json.dumps(data).encode()
        try:
            timeout = aiohttp.ClientTimeout(total=10 if operation=="status" else 310, connect=6)
            async with aiohttp.ClientSession(timeout=timeout, trust_env=False) as session:
                async with session.request("GET" if data is None else "POST", url+operation,
                        data=data, ssl=tls, headers=headers, allow_redirects=False) as response:
                    if response.status == 404 and operation in ("ask","demo"):
                        raise VoiceError("Uppdatera Voice på AI-servern för den här funktionen.")
                    if response.status == 401:
                        raise VoiceError("Kontrollera lösenordet för Voice.")
                    result = await response.json()
                    if response.status != 200:
                        raise VoiceError(str(result.get("detail","Fel i Voice"))[:200])
                    return result
        except (aiohttp.ClientError, OSError, TimeoutError, ValueError):
            raise VoiceError("Inget svar från Voice. Kontrollera nätverk, certifikat och tjänst.") from None

    def latest(self, uid):
        pair = self.inbox.get(uid)
        if pair and time.monotonic() - pair[0] < 1800:
            return pair[1]
        return None


class Audio(HomeAssistantView):
    url = "/api/mechmind_live/voice/audio"
    name = "api:mechmind_live:voice:audio"
    requires_auth = True

    async def post(self, request):
        if not request["hass_user"].is_admin:
            raise web.HTTPForbidden()
        if not 0 < (request.content_length or 0) <= LIMIT:
            return self.json({"error":"Välj en ljudfil på högst 25 MB."}, status_code=413)
        buf = bytearray()
        async for part in request.content.iter_chunked(65536):
            if len(buf)+len(part)>LIMIT:
                raise web.HTTPRequestEntityTooLarge(max_size=LIMIT, actual_size=len(buf)+len(part))
            buf.extend(part)
        try:
            return self.json(await self.bridge.call("speech", bytes(buf)))
        except VoiceError as exc:
            return self.json({"error":str(exc)},status_code=502)


class Setup(HomeAssistantView):
    url = "/api/mechmind_live/voice/setup"
    name = "api:mechmind_live:voice:setup"
    requires_auth = True

    async def post(self, request):
        if not request["hass_user"].is_admin:
            raise web.HTTPForbidden()
        if not 0 < (request.content_length or 0) <= 6000:
            raise web.HTTPBadRequest()
        raw = await request.text()
        try:
            target = await self.bridge.connect(raw)
            result = await self.bridge.call("status",target=target)
            await self.bridge.store.async_save({"config":raw})
            self.bridge.target = target
            return self.json(result)
        except VoiceError as exc:
            return self.json({"error":str(exc)},status_code=400)


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/voice",
    vol.Required("op"): vol.In(["status","today","suggest","latest","ask","demo"]),
    vol.Optional("text",default=""): vol.All(str, vol.Length(max=6000)),
    vol.Optional("model",default="qwen3.8:27b"): vol.All(str, vol.Length(max=100)),
})
@websocket_api.require_admin
@websocket_api.async_response
async def command(hass, connection, msg):
    bridge = hass.data[KEY]
    op, text = msg["op"],msg["text"]
    try:
        if op == "today":
            result = {"answer":today(hass,text)}
        elif op == "latest":
            result = {"draft":bridge.latest(connection.user.id)}
        elif op == "demo":
            result = await bridge.call(op, {})
        elif op in ("suggest","ask"):
            result = await bridge.call(op,{"text":text,"model":msg["model"]})
        elif not bridge.target:
            result = {"configured":False}
        else:
            result = await bridge.call("status")
        connection.send_result(msg["id"],result)
    except VoiceError as exc:
        connection.send_error(msg["id"],"voice_error",str(exc))


async def setup_voice(hass):
    bridge = hass.data[KEY] = Bridge(hass)
    saved = await bridge.store.async_load()
    if saved:
        try:
            bridge.target = await bridge.connect(saved["config"])
        except (VoiceError,KeyError):
            pass
    websocket_api.async_register_command(hass,command)
    for view in (Audio(),Setup()):
        view.bridge = bridge
        hass.http.register_view(view)
    await hass.http.async_register_static_paths([
        StaticPathConfig("/mechmind_live_assets/voice.js", str(Path(__file__).with_name("voice.js")),False)
    ])
