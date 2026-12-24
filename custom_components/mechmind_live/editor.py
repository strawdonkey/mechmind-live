"""Local site drafts. Preview never touches a running session or HA's event bus."""
from copy import deepcopy

from .flows import Map
from .runtime import Session
from .scenarios import workshop


def editable(entry):
    return entry.domain == "mechmind_live" and entry.data.get("mode") in ("site", "demo")


def describe(entry):
    return {
        "id": entry.entry_id,
        "name": entry.title,
        "mode": entry.data["mode"],
        "prefix": entry.data.get("prefix", ""),
        "waiting": bool(entry.data.get("await_layout") and "layout" not in entry.options),
        "revision": entry.modified_at.isoformat(),
        "layout": deepcopy(entry.options.get("layout", workshop())),
    }


def check(entry, revision, layout):
    if not entry or not editable(entry) or entry.disabled_by is not None:
        raise ValueError("missing")
    if entry.modified_at.isoformat() != revision:
        raise ValueError("stale")
    Map(layout)


def preview(layout):
    if not layout.get("simulation"):
        return None
    observations = []
    session = Session(layout, True, observations.append)
    session.scenario = "Egen sekvens"
    session.advance(all_steps=True)
    return {"counts": session.flow.counts,
            "positions": {k: v.place for k, v in session.flow.vehicles.items()},
            "steps": [{"status": x["status"], "reason": x["reason"],
                       "position": x["position"]} for x in observations]}
