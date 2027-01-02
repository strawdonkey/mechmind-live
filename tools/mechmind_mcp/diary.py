"""One-way projection of MechMind Live 0.27 Verifier statistics, never raw records."""
import json
import os
import sqlite3
import sys
import tempfile
import time
from contextlib import closing
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fleet import observation

ZONE = ZoneInfo("Europe/Stockholm")
CACHE = Path("/run/mechmind-mcp/passages.json")


def local(ts):
    return datetime.fromtimestamp(ts, ZONE)


def project(db, now):
    start = local(now).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=6)
    events = []
    observations = []
    excluded = 0
    with closing(sqlite3.connect(db.as_uri() + "?mode=ro", uri=True, timeout=2)) as con:
        con.execute("PRAGMA query_only=ON")
        con.execute("PRAGMA trusted_schema=OFF")
        rows = con.execute(
            "SELECT ts,data FROM verified WHERE ts>=? AND ts<=? ORDER BY ts,id LIMIT 20001",
            (start.timestamp(), now))
        for i, (ts, raw) in enumerate(rows):
            if i >= 20000:
                raise ValueError("Too many records, refusing partial results")
            v = json.loads(raw)
            direction = v.get("direction86") or (v.get("review") or {}).get("direction") or v["dir"]
            late = (v.get("portal10") or {}).get("grade") == "late"
            if not v.get("test") and v["status"] not in ("reject", "skip") and (
                    not late or v["status"] == "manual"):
                observations.append(observation(v, ts, direction))
            if v.get("test") or v["status"] == "reject" or direction not in ("in", "out") or (
                    late and v["status"] != "manual"):
                excluded += 1
                continue
            events.append([ts, direction, bool(v.get("duplicate")), v["status"] == "manual"])
    return dict(as_of=now, start=start.timestamp(), observations=observations, events=events, excluded=excluded)


def publish(db, dest=CACHE):
    snapshot = project(db, time.time())
    with tempfile.NamedTemporaryFile(mode="w", dir=dest.parent, delete=False) as out:
        json.dump(snapshot, out, allow_nan=False)
    os.chmod(out.name, 0o640)
    os.replace(out.name, dest)


def load_snapshot(path=CACHE, now=None):
    if not path.is_file():
        raise ValueError("Datakälla saknas")
    data = json.loads(path.read_text())
    end = data["as_of"]
    if not 0 <= (time.time() if now is None else now) - end <= 180:
        raise ValueError("För gammalt underlag. Kontrollera insamlaren.")
    return data


def report(day="", *, path=CACHE, now=None):
    data = load_snapshot(path, now)
    end = data["as_of"]
    first = local(data["start"]).date()
    dates = [(first + timedelta(days=i)).isoformat() for i in range(7)]
    if day and day not in dates:
        raise ValueError("Välj ett datum från sjudagarsöversikten")
    latest = local(data["events"][-1][0]).date().isoformat() if data["events"] else None
    day = day or latest
    daily = {d: {"in": 0, "ut": 0, "möjliga_dubletter": 0} for d in dates}
    recent = {"in": 0, "ut": 0}
    details = []
    for ts, direction, duplicate, manual in data["events"]:
        stamp = local(ts)
        d = stamp.date().isoformat()
        key = {"in": "in", "out": "ut"}[direction]
        daily[d][key] += 1
        daily[d]["möjliga_dubletter"] += int(duplicate)
        if ts > end - 86400:
            recent[key] += 1
        if d == day:
            details.append(dict(tid=stamp.isoformat(timespec="seconds"), riktning=key,
                                möjlig_dublett=duplicate, manuell=manual))
    result = dict(källa="MechMind Live / verified", tidszon=ZONE.key,
                  till=local(end).isoformat(timespec="seconds"), dygn=daily,
                  senaste_aktiva_dag=latest, senaste_24h=recent, bortvalda_7d=data["excluded"],
                  begränsning="Registrerade passager, ej unika fordon. Noll bevisar inte tom lokal. "
                              "Dagens data är partiella. Drift och historiktäckning är okända.")
    if day:
        result.update(datum=day, passager=details[:100], utelämnade=max(0, len(details)-100))
    return result


if __name__ == "__main__":
    publish(Path(sys.argv[1]))
