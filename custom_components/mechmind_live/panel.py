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
    diagnostic=msg.get("example",{}).get("diagnostic")
    if diagnostic in ("watch24","people17","registry13","privacy18","subject18","movements16","photo19","recheck19","reanalysis28"):
        log18(hass,connection,diagnostic+"."+msg["action"])
    if diagnostic=="subject18" and hass.data[JOURNAL16].policy["ownerOnly"] and not connection.user.is_owner:
        connection.send_result(msg["id"],{"error":"owner18"})
        return
    if diagnostic=="movements16" and not hass.data[JOURNAL16].policy["match"]:
        connection.send_result(msg["id"],{"rows":[],"more":False,"until":0})
        return
    nonce = secrets.token_hex(12)
    packet = {key: msg[key] for key in ("action", "rules", "rev", "example") if key in msg}
    packet["nonce"] = nonce
    profile_data = await hass.data["mechmind_live.workshop"].async_load()
    if not profile_data or not profile_data.get("revision"):
        connection.send_error(msg["id"], "no_profile", "Skapa först en profil under Verkstad.")
        return
    packet["revision"] = profile_data["revision"]
    pieces25={}
    if diagnostic=="studio25" and msg["example"].get("mode") in ("prepare","compare"):
        log18(hass,connection,"studio25."+msg["example"]["mode"])
    if diagnostic=="watch24":
        from homeassistant.helpers import entity_registry as er
        journal=hass.data[JOURNAL16]
        packet["example"]=dict(packet["example"])
        arg24=packet["example"]
        selected=arg24.pop("devices",[])
        bindings={}
        for entity in journal.phones24:
            entry=er.async_get(hass).async_get(entity)
            if entry and entry.platform=="unifi" and entry.disabled_by is None:
                bindings[entity]=entry.id
        if (type(selected)!=list or len(selected)>60 or
            any(type(x)!=str or x not in bindings for x in selected)):
            connection.send_result(msg["id"],{"error":"invalid"})
            return
        if arg24.get("mode")=="config" and msg["action"]=="save" and arg24.get("fields",{}).get("staff") and not selected:
            connection.send_result(msg["id"],{"error":"needStaff"})
            return
    wire = json.dumps(packet, ensure_ascii=False)
    if len(wire.encode()) > (16384 if diagnostic in ("watch24","studio25") else 2200):
        connection.send_error(msg["id"], "invalid", "För stora indata.")
        return
    done = asyncio.get_running_loop().create_future()

    @callback
    def receive(message):
        if done.done() or message.retain or len(message.payload) > 131072:
            return
        try:
            part, total, raw = json.loads(message.payload)
            if diagnostic=="studio25" and msg["example"].get("mode")=="images" and total!=1:
                if not (type(part)==type(total)==int and 0<=part<total<=19 and type(raw)==str and len(raw)<=90000):
                    return
                pieces25[part]=raw
                if len(pieces25)!=total or set(pieces25)!=set(range(total)):
                    return
                raw=''.join(pieces25[i] for i in range(total))
                part,total=0,1
            if part == 0 and total == 1:
                result = json.loads(raw)
                if isinstance(result, dict):
                    done.set_result(result)
        except (ValueError, TypeError):
            return

    unsubscribe = None
    try:
        async with asyncio.timeout(35 if diagnostic=="studio25" else 12):
            unsubscribe = await mqtt.async_subscribe(hass, f"{base}/media/reply/{nonce}", receive, qos=1)
            await mqtt.async_publish(hass, f"{base}/rules/request", wire, qos=0, retain=False)
            result = await done
        if diagnostic=="watch24" and arg24.get("mode")=="config" and not result.get("error"):
            if result.get("saved") and msg["action"]=="save":
                p=result["fields"]
                w=dict(rev=result["rev"],active=p["enabled"] and p["staff"],
                    devices={k:bindings[k] for k in selected if p["staff"]},
                    start=p["start"],end=p["end"],weekend=p["weekend"])
                if w["rev"]>journal.watch24.get("rev",-1):
                    journal.watch24=w
                    await journal.store24.async_save(w)
                    await journal.pulse24()
            result["choices"]=sorted(bindings)
            result["devices"]=[k for k,v in journal.watch24.get("devices",{}).items() if bindings.get(k)==v]
            result["privacy"]=bool(journal.policy["live"] and journal.policy["match"])
        connection.send_result(msg["id"], result)
    except Exception:
        connection.send_error(msg["id"], "offline", "Svar saknas. Läs in igen och kontrollera MQTT och worker 0.26.0.")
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


# 0.26.0: HA-private radio transitions. No phone data goes to MQTT or the worker.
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


PRIV18 = "mechmind_live.privacy18"
AUD18 = PRIV18 + ".access"
NOTES18 = ("purpose", "basis", "balance", "risk", "notice", "staff", "contact",
           "incident", "case", "frigate", "unifi", "recorder", "backups")


def defaults18(existing=False):
    return dict(live=existing, area=existing, record=existing, match=existing,
                work=not existing, start="07:00", end="17:00", days=[0,1,2,3,4],
                hours=72, limit=500, audit=False, ownerOnly=False, auditDays=7, cameraHours=72,
                notes={k:"" for k in NOTES18})


def validate18(raw):
    import re
    d = defaults18()
    if not isinstance(raw,dict) or set(raw)!=set(d):
        raise ValueError
    for key in ("live","area","record","match","work","audit","ownerOnly"):
        if type(raw[key]) is not bool:
            raise ValueError
    for key,high in (("hours",72),("limit",500),("auditDays",365),("cameraHours",8760)):
        if type(raw[key]) is not int or not 1<=raw[key]<=high:
            raise ValueError
    for key in ("start","end"):
        if not isinstance(raw[key],str) or not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",raw[key]):
            raise ValueError
    days=raw["days"]
    if not isinstance(days,list) or len(days)>7 or any(type(i)!=int or not 0<=i<=6 for i in days):
        raise ValueError
    if raw["work"] and (not days or raw["start"]==raw["end"]):
        raise ValueError
    notes=raw["notes"]
    if not isinstance(notes,dict) or set(notes)!=set(NOTES18) or any(
        not isinstance(s,str) or len(s)>3000 for s in notes.values()):
        raise ValueError
    return dict(raw, days=sorted(set(days)))


def shift18(p, local):
    if not p["work"]:
        return True
    t,day=local.strftime("%H:%M"),local.weekday()
    a,b=p["start"],p["end"]
    if a<b:
        return day in p["days"] and a<=t<b
    return (t>=a and day in p["days"]) or (t<b and (day-1)%7 in p["days"])


def flags18(j):
    from homeassistant.util import dt
    p=j.policy
    return dict(live=p["live"] and shift18(p,dt.now()),area=p["area"],
                match=p["match"],record=p["record"],hours=p["hours"],limit=p["limit"])


@callback
def log18(hass, connection, what):
    import time
    j=hass.data.get(JOURNAL16)
    if not j or not j.policy["audit"]:
        return
    now=int(time.time())
    user=connection.user
    actor=user.id
    if any(x[1]==actor and x[2]==what and now-x[0]<60 for x in j.access[-20:]):
        return
    j.access.append([now,actor,what,str(user.name or actor)[:64]])
    j.trim_access(True)


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/privacy18",
    vol.Required("action"): vol.In(["read","save","export","erase"]),
    vol.Optional("fields"): dict,
    vol.Optional("rev"): int,
    vol.Optional("presenceRev"): int,
    vol.Optional("record"): dict,
    vol.Optional("entity"): str,
    vol.Optional("confirm"): bool,
    vol.Optional("window"): int,
})
@websocket_api.require_admin
@websocket_api.async_response
async def privacy18(hass, connection, msg):
    from homeassistant.helpers import entity_registry as er
    j=hass.data[JOURNAL16]
    store, lock=hass.data[PRESENCE_KEY]
    async with lock:
        cfg=await store.async_load() or {"rev":0,"window":5,"phones":[],"aps":[]}
        action=msg["action"]
        def error(code):
            connection.send_result(msg["id"],{"error":code})
        if action!="read" and (msg.get("rev")!=j.pRev or msg.get("presenceRev")!=cfg["rev"]):
            return error("v122stale")
        if action in ("erase","export") and j.policy["ownerOnly"] and not connection.user.is_owner:
            return error("owner18")
        if action=="save":
            try:
                p=validate18(msg["fields"])
                if p["ownerOnly"]!=j.policy["ownerOnly"] and not connection.user.is_owner:
                    return error("owner18")
                changes=msg["record"]
                window=msg["window"]
                if set(changes)!={x["entity"] for x in cfg["phones"]} or not 1<=window<=30:
                    raise ValueError
                phones=[]
                for prev in cfg["phones"]:
                    item=dict(prev)
                    entity=item["entity"]
                    if type(changes[entity]) is not bool:
                        raise ValueError
                    if changes[entity]:
                        entry=er.async_get(hass).async_get(entity)
                        if not entry or entry.platform!="unifi" or entry.disabled_by or (
                            prev.get("binding") and prev["binding"]!=entry.id):
                            raise ValueError
                        item.update(record=True,binding=entry.id)
                    else:
                        item.pop("record",None)
                    phones.append(item)
                if (p["hours"]<j.policy["hours"] or p["limit"]<j.policy["limit"] or
                    p["auditDays"]<j.policy["auditDays"]) and msg.get("confirm") is not True:
                    return error("confirm18")
            except (ValueError,KeyError,TypeError):
                return error("invalid")
            cfg=dict(cfg,phones=phones,window=window,rev=cfg["rev"]+1,privacy18=p,privacyRev=j.pRev+1)
            await store.async_save(cfg)
            j.policy=p
            j.pRev+=1
            j.configure(cfg)
            j.trim()
        if action in ("export","erase"):
            phone=next((x for x in cfg["phones"] if x["entity"]==msg.get("entity")),None)
            if not phone or not phone.get("binding"):
                return error("invalid")
            events=[r for r in j.rows if r["binding"]==phone["binding"]]
            if action=="erase":
                if msg.get("confirm") is not True:
                    return error("confirm18")
                j.rows=[r for r in j.rows if r["binding"]!=phone["binding"]]
                j.flush()
            log18(hass,connection,"radio."+action)
            connection.send_result(msg["id"],dict(count=len(events),events=events if action=="export" else []))
            return
        log18(hass,connection,"privacy."+action)
        j.trim_access()
        connection.send_result(msg["id"],dict(rev=j.pRev,fields=j.policy,presenceRev=cfg["rev"],
            window=cfg["window"],count=len(j.rows),owner=connection.user.is_owner,active=len(j.targets),saved=action=="save",
            phones=[{k:v for k,v in x.items() if k!="binding"} for x in cfg["phones"]],
            access=list(reversed(j.access))))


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
        self.policy=config.get("privacy18",defaults18(bool(config.get("phones"))))
        self.pRev=config.get("privacyRev",0)
        self.access_store=Store(self.hass,1,AUD18,private=True)
        self.access=(await self.access_store.async_load() or {}).get("rows",[])
        self.rows = (await self.store.async_load() or {}).get("rows", [])
        self.trim()
        self.store24=Store(self.hass,1,JOURNAL16+".watch24",private=True)
        self.watch24=await self.store24.async_load() or {}
        self.configure(config)
        async_track_time_interval(self.hass,self.pulse24,timedelta(seconds=25))
        async_track_time_interval(self.hass, self.trim, timedelta(minutes=10))

    @callback
    def trim(self, *_):
        import time
        p=getattr(self,"policy",{})
        if hasattr(self,"access"):
            self.trim_access()
        cutoff = time.time() - p.get("hours",72)*3600
        recent = [row for row in self.rows if row["ts"] >= cutoff][-p.get("limit",500):]
        if len(recent) != len(self.rows):
            self.rows = recent
            self.flush()

    @callback
    def trim_access(self, force=False):
        import time
        cutoff=time.time()-self.policy["auditDays"]*86400
        rows=[r for r in self.access if r[0]>=cutoff][-1000:]
        if force or len(rows)!=len(self.access):
            self.access=rows
            self.access_store.async_delay_save(lambda:{"rows":list(self.access)},2)

    @callback
    def flush(self):
        self.store.async_delay_save(lambda: {"rows": list(self.rows)}, 2)

    async def pulse24(self, *_):
        # Only an aggregate, only when explicitly selected. No retained MQTT state.
        from homeassistant.components import mqtt
        from homeassistant.helpers import entity_registry as er
        from homeassistant.util import dt
        import json
        w=self.watch24
        now=dt.now()
        if not w.get("active") or not w.get("devices") or not self.hass.is_running:
            return
        clock=now.strftime("%H:%M")
        a,b=w['start'],w['end']
        if not ((w['weekend'] and now.weekday()>=5) or (a<=clock<b if a<b else clock>=a or clock<b)):
            return
        if not self.policy["live"] or not self.policy["match"] or not shift18(self.policy,now):
            return
        registry=er.async_get(self.hass)
        states=[]
        for key,binding in w["devices"].items():
            entry=registry.async_get(key)
            s=self.hass.states.get(key)
            if (not entry or entry.platform!="unifi" or entry.id!=binding or not s
                or key not in self.phones24 or s.attributes.get("restored")
                or s.attributes.get("source_type")!="router"):
                states.append("unknown")
            else:
                states.append(s.state)
        state="present" if "home" in states else "away" if all(x=="not_home" for x in states) else "uncertain"
        try:
            await mqtt.async_publish(self.hass, "mechmind/live/workshop/v1/watch24/staff",
                json.dumps(dict(rev=w["rev"],state=state,at=int(now.timestamp()))),qos=0,retain=False)
        except Exception:
            return  # Worker expires old samples, keeping full sensitivity.

    @callback
    def configure(self, config):
        self.phones24={row["entity"] for row in config.get("phones",[])}
        from homeassistant.helpers.event import async_track_state_change_event
        if self.off:
            self.off()
            self.off = None
        self.targets = {p["entity"]: p["binding"] for p in config.get("phones", [])
                        if self.policy["record"] and p.get("record") and p.get("binding")}
        if self.targets:
            self.off = async_track_state_change_event(self.hass, list(self.targets), self.changed)

    @callback
    def changed(self, event):
        from homeassistant.helpers import entity_registry as er
        from homeassistant.util import dt
        if not self.hass.is_running or not shift18(self.policy,dt.as_local(event.time_fired)):
            return
        entity = event.data["entity_id"]
        entry = er.async_get(self.hass).async_get(entity)
        if not entry or entry.platform != "unifi" or self.targets.get(entity) != entry.id:
            return
        move = transition16(event.data.get("old_state"), event.data.get("new_state"))
        if move and not self.policy["area"]:
            if all(move):
                return
            move=tuple("home" if mac else "" for mac in move)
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
        area=getattr(self,"policy",{}).get("area",True)
        def label(value):
            return value if area or not value else "home"
        return [dict(ts=r["ts"], entity=names[r["binding"]], src=label(r["src"]), dst=label(r["dst"]))
                for r in reversed(self.rows) if r["binding"] in names and (area or not (r["src"] and r["dst"]))]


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
            log18(hass,connection,"presence."+msg["action"])
            if msg["action"] == "history":
                connection.send_result(msg["id"], {"rev": data["rev"], "events": journal.history(data), "flags":flags18(journal)})
                return
            if msg["action"] == "simulate":
                result = simulate_presence(msg.get("kind"), msg.get("minutes"), data["window"], msg.get("assigned"))
                connection.send_result(msg["id"], result)
                return
            registry = er.async_get(hass)
            wifi=wifi26_choices(hass,registry,{p['entity'] for p in data['phones']})
            choices=sorted(wifi)
            if msg["action"] == "save":
                if msg.get("rev") != data["rev"]:
                    connection.send_error(msg["id"], "stale", "Reload")
                    return
                saved = clean_presence(msg.get("fields", {}), choices)
                for phone, fields in zip(saved["phones"], msg["fields"]["phones"], strict=True):
                    if fields.get("record") is True:
                        if wifi[phone['entity']]['status']!='active':raise ValueError()
                        phone["record"] = True
                        phone["binding"] = registry.async_get(phone["entity"]).id
                data = dict(saved, rev=data["rev"] + 1, privacy18=journal.policy,privacyRev=journal.pRev)
                await store.async_save(data)
                journal.configure(data)
            public = dict(data, wifi26=wifi, choices=choices,flags=flags18(journal))
            public.pop("privacy18",None)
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


def sync27(config, previous, devices, name, wifi, registry):
    """Update just this person's selections. A link alone never starts tracking."""
    phones = {p["entity"]:dict(p) for p in config["phones"]}
    old_ids = {d["entity"] for d in previous if d["entity"]}
    current = {d.get("entity") for d in devices}
    for key in old_ids-current:
        phones.pop(key, None)
    for d in devices:
        key = d.get("entity")
        live, record = d.get("presence"), d.get("record")
        if type(live) is not bool or type(record) is not bool or record and not live:
            raise ValueError
        if not live:
            if key in old_ids:
                phones.pop(key, None)
            elif key in phones:
                # A pre-existing standalone assignment must be adopted before removal.
                raise ValueError
            continue
        if not key:
            raise ValueError
        old = phones.get(key)
        if old and bool(old.get("record")) == record:
            continue  # Keep the original HA binding even during a temporary outage.
        phone = dict(old or {"name": name, "entity": key, "plate": ""})
        if record or not old:
            entry = registry.async_get(key)
            if (not entry or entry.platform != "unifi" or entry.disabled_by is not None
                    or wifi.get(key, {}).get("status") != "active"):
                raise ValueError
            if record:
                phone.update(record=True, binding=entry.id)
        if not record:
            phone.pop("record", None)
            phone.pop("binding", None)
        phones[key] = phone
    rows = list(phones.values())
    if rows == config["phones"]:
        return config
    updated = dict(config, phones=rows, rev=config["rev"]+1)
    clean_presence(updated, set(phones))
    return updated


async def save27(store, data, updated, radio, cfg, next_cfg, journal):
    await store.async_save(updated)
    if next_cfg is cfg:
        return
    try:
        await radio.async_save(next_cfg)
    except Exception:
        await store.async_save(data)
        raise
    journal.configure(next_cfg)


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/devices17",
    vol.Required("action"): vol.In(["read", "save"]),
    vol.Optional("rev"): int,
    vol.Optional("person"): str,
    vol.Optional("devices"): list,
    vol.Optional("presenceRev"): int,
    vol.Optional("alias"): str,
})
@websocket_api.require_admin
@websocket_api.async_response
async def devices17(hass, connection, msg):
    from homeassistant.helpers import entity_registry as er
    log18(hass,connection,"devices."+msg["action"])
    store, lock = hass.data[DEVICES17]
    radio, radio_lock = hass.data[PRESENCE_KEY]
    async with lock, radio_lock:
        data = await store.async_load() or {"rev": 0, "links": {}}
        cfg = await radio.async_load() or {"rev":0, "window":5, "phones":[], "aps":[]}
        registry = er.async_get(hass)
        known = {p['entity'] for group in data['links'].values() for p in group}
        wifi = wifi26_choices(hass,registry,known | {p["entity"] for p in cfg["phones"]})
        choices = sorted(wifi)
        if msg["action"] == "save":
            if msg.get("rev") != data["rev"] or msg.get("presenceRev") != cfg["rev"]:
                connection.send_result(msg["id"], {"error":"v122stale"})
                return
            try:
                person, devices = msg["person"], msg["devices"]
                updated = change_devices17(data, person, devices, choices)
                next_cfg = sync27(cfg, data["links"].get(person, []), devices,
                                  msg["alias"], wifi, registry)
            except (KeyError, ValueError):
                connection.send_result(msg["id"], {"error":"p17invalid"})
                return
            await save27(store, data, updated, radio, cfg, next_cfg, hass.data[JOURNAL16])
            data = updated
        connection.send_result(msg["id"], dict(data, wifi26=wifi, choices=choices, saved=msg["action"]=="save"))


# Admin-only, read the local UniFi integration cache. No credentials or MQTT.
def mac26(value):
    import re
    if not isinstance(value,str):return ''
    m=value.lower().replace('-',':')
    return m if re.fullmatch('(?:[0-9a-f]{2}:){5}[0-9a-f]{2}',m) else ''


def wifi26_catalog(hass,registry,now):
    rows={}
    active=set()
    indexed={}
    for e in registry.entities.values():
        if e.platform!='unifi' or not e.entity_id.startswith('device_tracker.'):continue
        state=hass.states.get(e.entity_id)
        attrs=state.attributes if state else {}
        mac=mac26(attrs.get('mac')) or mac26(str(e.unique_id)[-17:])
        if not mac:continue
        key=(e.config_entry_id,mac)
        indexed[key]=e
        if e.disabled_by is not None or not state or attrs.get('source_type')!='router':continue
        active.add(e.entity_id)
        ap=mac26(attrs.get('ap_mac'))
        rows[key]=dict(site=key[0],mac=mac,name=str(attrs.get('friendly_name') or e.entity_id)[:80],
                       id=e.entity_id,online=bool(ap and state.state=='home'),status='active',ap=ap)
    loaded=0
    for entry in hass.config_entries.async_entries('unifi'):
        hub=getattr(entry,'runtime_data',None)
        api=getattr(hub,'api',None)
        clients=getattr(api,'clients',None)
        if clients is None:continue
        loaded+=1
        infra={mac26(getattr(dev,'mac',None)) for dev in getattr(api,'devices',{}).values()}
        for mac in infra:
            key=entry.entry_id,mac
            rows.pop(key,None)
        for c in clients.values():
            mac=mac26(getattr(c,'mac',None))
            if not mac or mac in infra:continue
            key=entry.entry_id,mac
            e=indexed.get(key)
            if getattr(c,'is_wired',True):
                rows.pop(key,None)
                continue
            ap=mac26(getattr(c,'access_point_mac',None))
            ssid=str(getattr(c,'essid',None) or '')[:64]
            allowed=getattr(getattr(hub,'config',None),'option_ssid_filter',())
            if allowed and ssid not in allowed:
                rows.pop(key,None)
                continue
            seen=getattr(c,'last_seen',None)
            online=bool(ap and isinstance(seen,(int,float)) and -60<=now-seen<=300)
            if not online and key not in rows:continue
            name=str(getattr(c,'name',None) or getattr(c,'hostname',None) or rows.get(key,{}).get('name') or '')[:80]
            entity=e.entity_id if e and e.entity_id in active else ''
            status='active' if entity else 'disabled' if e and e.disabled_by is not None else 'new'
            if e and status=='new':
                entity=e.entity_id
            if e and e.disabled_by=='integration':
                entity=e.entity_id
                status='available'
            rows[key]=dict(site=key[0],mac=mac,name=name,id=entity,online=online,status=status,ap=ap,ssid=ssid)
    # Do not offer infrastructure trackers just because they also use source_type router.
    choices=[r for r in rows.values() if r['online'] or r['id'] and r['ap']]
    return sorted(choices,key=lambda r:(not r['online'],r['name'].casefold(),r['mac'])),loaded


def wifi26_choices(hass,registry,old):
    import time
    choices={}
    for e in registry.entities.values():
        if e.platform!='unifi' or not e.entity_id.startswith('device_tracker.'):continue
        state=hass.states.get(e.entity_id)
        attr=state.attributes if state else {}
        mac=mac26(attr.get('mac')) or mac26(str(e.unique_id)[-17:])
        if not mac:continue
        if e.entity_id not in old and (not mac26(str(e.unique_id)[-17:]) or len(e.unique_id)<=17):continue
        if e.entity_id not in old and (e.disabled_by is not None or not state or attr.get('source_type')!='router'):continue
        choices[e.entity_id]=dict(mac=mac,name=str(attr.get('friendly_name') or e.original_name or e.entity_id)[:80],
            status='active' if e.disabled_by is None and state and attr.get('source_type')=='router' else 'disabled')
    for row in wifi26_catalog(hass,registry,time.time())[0]:
        if row['id']:choices[row['id']]=row
    return choices


def wifi26_add(hass,rows,site,mac,registry=None):
    item=next((r for r in rows if r['site']==site and r['mac']==mac and r['online']),None)
    if item and item['status']=='available' and registry:
        e=registry.async_get(item['id'])
        if (not e or e.disabled_by!='integration' or e.config_entry_id!=site
            or e.platform!='unifi' or mac26(str(e.unique_id)[-17:])!=mac):return 'reload'
        registry.async_update_entity(item['id'],disabled_by=None)
        return 'pending'
    if not item or item['status']!='new':return 'reload'
    entry=hass.config_entries.async_get_entry(site)
    if not entry or entry.domain!='unifi':return 'reload'
    # Same per-client allowlist as UniFi Network > Create entities from network clients.
    options=dict(entry.options)
    old=options.get('client_source',[])
    if not isinstance(old,(list,tuple)) or mac in old:return 'pending'
    options['client_source']=[*old,mac]
    hass.config_entries.async_update_entry(entry,options=options)
    return 'pending'


@websocket_api.websocket_command({
    vol.Required("type"): "mechmind_live/wifi26",
    vol.Required("action"): vol.In(["read","activate"]),
    vol.Optional("site"): str,
    vol.Optional("mac"): str,
    vol.Optional("confirmed"): bool,
})
@websocket_api.require_admin
@websocket_api.async_response
async def wifi26(hass,connection,msg):
    import time
    from homeassistant.helpers import entity_registry as er
    registry=er.async_get(hass)
    rows,loaded=wifi26_catalog(hass,registry,time.time())
    if msg["action"]=="activate":
        if msg.get("confirmed") is not True:
            connection.send_result(msg["id"],{"error":"reload"})
            return
        result=wifi26_add(hass,rows,msg.get("site"),msg.get("mac"),registry)
        log18(hass,connection,"wifi26.activate")
        connection.send_result(msg["id"],{"status":result})
        return
    connection.send_result(msg["id"],dict(rows=rows,loaded=loaded))


async def register(hass):
    import asyncio
    hass.data[PRESENCE_KEY] = (Store(hass, 1, PRESENCE_KEY, private=True), asyncio.Lock())
    hass.data[JOURNAL16] = RadioJournal(hass)
    await hass.data[JOURNAL16].start(await hass.data[PRESENCE_KEY][0].async_load() or {})
    hass.data[DEVICES17] = (Store(hass, 1, DEVICES17, private=True), asyncio.Lock())
    websocket_api.async_register_command(hass, privacy18)
    websocket_api.async_register_command(hass, devices17)
    websocket_api.async_register_command(hass, wifi26)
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
        module_url="/mechmind_live_assets/bootstrap.js?v=02700", require_admin=True, embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-workshop", webcomponent_name="mechmind-workshop-8",
        sidebar_title="MechMind · Verkstad", sidebar_icon="mdi:garage-variant",
        module_url="/mechmind_live_assets/bootstrap.js?v=02700", require_admin=True,
        embed_iframe=False,
    )
    await panel_custom.async_register_panel(
        hass, frontend_url_path="mechmind-regler", webcomponent_name="mechmind-rules-8",
        module_url="/mechmind_live_assets/bootstrap.js?v=02700", require_admin=True,
        embed_iframe=False,
    )
