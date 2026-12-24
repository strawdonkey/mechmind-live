"""Small, deterministic vehicle flow engine. No HA or I/O dependencies."""

from dataclasses import dataclass, field
from copy import deepcopy
from math import isfinite
from time import time
import re

KEY = re.compile(r"[A-Za-z0-9_-]{1,64}")
PLATE = re.compile(r"[A-Z]{3}[0-9]{2}[0-9A-Z]")


def _require(condition, message):
    if not condition:
        raise ValueError(message)


def _key(value):
    return isinstance(value, str) and KEY.fullmatch(value)


def _number(value):
    return type(value) in (float, int) and 0 <= value < 1e12 and isfinite(value)


class Map:
    """Map a camera/zone pair to a location. Edges are directional."""

    def __init__(self, schema):
        _require(isinstance(schema, dict), "map")
        self.locations = schema.get("locations")
        self.cameras = schema.get("cameras")
        edges = schema.get("routes")
        for group in (self.locations, self.cameras):
            _require(isinstance(group, dict) and 1 <= len(group) <= 256, "size")
            _require(all(_key(k) and isinstance(v, dict) for k, v in group.items()), "keys")
        areas = schema.get("areas", {})
        _require(isinstance(areas, dict) and len(areas) <= 256, "areas")
        for group in (areas, self.locations, self.cameras):
            for key, cfg in group.items():
                _require(_key(key) and isinstance(cfg, dict), "keys")
                label = cfg.get("name", key)
                _require(isinstance(label, str) and 1 <= len(label.strip()) <= 80, "label")
        for cfg in self.locations.values():
            if "areas" in schema:
                _require(_key(cfg.get("area")) and cfg["area"] in areas, "area")
            for coord in ("x", "y"):
                _require(_number(cfg.get(coord, 0)) and cfg.get(coord, 0) <= 50000, "coordinate")
        sequence = schema.get("simulation", [])
        _require(isinstance(sequence, list) and len(sequence) <= 100, "simulation")
        for step in sequence:
            _require(isinstance(step, list) and len(step) == 4, "step")
            t, cam, z, plate = step
            _require(_number(t) and t <= 86400 and _key(cam) and cam in self.cameras
                     and _key(z) and isinstance(self.cameras[cam].get("zones"), dict)
                     and z in self.cameras[cam]["zones"]
                     and isinstance(plate, str) and (not plate or PLATE.fullmatch(plate)), "step")
        self.routes = {}
        views = {name: set() for name in self.locations}
        for name, cfg in self.cameras.items():
            zones = cfg.get("zones")
            tags = cfg.get("tags", [])
            _require(isinstance(tags, list) and all(_key(t) for t in tags), "tags")
            _require(isinstance(zones, dict) and 1 <= len(zones) <= 64, "zones")
            for zone, loc in zones.items():
                _require(_key(zone) and _key(loc) and loc in views, "unknown location")
                views[loc].add(name)
        for loc, cfg in self.locations.items():
            _require(_key(cfg.get("area")), "area")
            count = cfg.get("confirm", 1)
            _require(type(count) is int and 1 <= count <= len(views[loc]), "confirm")
        _require(isinstance(edges, list) and 1 <= len(edges) <= 4096, "routes")
        for row in edges:
            _require(isinstance(row, list) and len(row) == 4, "edge")
            a, b, low, high = row
            _require(_key(a) and _key(b) and a in views and b in views and a != b,
                     "unknown endpoint")
            _require(_number(low) and _number(high) and low < high <= 86400, "seconds")
            _require((a, b) not in self.routes, "duplicate edge")
            self.routes[a, b] = (low, high)


@dataclass
class Position:
    place: str = ""
    seen: float = 0
    evidence: set = field(default_factory=set)
    candidate: str = ""
    witnesses: set = field(default_factory=set)
    deadline: float = 0
    watermark: float = -1
    last_move: float = -1

    def clear_candidate(self):
        self.candidate = ""
        self.witnesses.clear()
        self.deadline = 0


class Flow:
    """Track only unambiguous per-plate evidence, never guess identity."""

    def __init__(self, schema):
        self.map = Map(deepcopy(schema))
        self.vehicles = {}
        self.tracks = {}
        self.counts = {"observed": 0, "confirmed": 0, "conflict": 0,
                       "expired": 0, "pending": 0, "support": 0, "ignored": 0}

    def _result(self, status, reason, plate, camera, loc, stamp, old=""):
        pos = self.vehicles.get(plate)
        self.counts[status] += 1
        return dict(status=status, reason=reason, plate=plate, camera=camera,
                    observed=loc, position=pos.place if pos else "", origin=old,
                    cameras=sorted(pos.evidence) if pos else [],
                    witnesses=sorted(pos.witnesses) if pos else [], timestamp=stamp)

    def expire(self, now):
        result = []
        for plate, pos in list(self.vehicles.items()):
            if pos.candidate and now > pos.deadline:
                result.append(self._result("expired", "missing_confirmation", plate,
                                           "", pos.candidate, now))
                pos.clear_candidate()
            if now - pos.watermark > 86400:
                del self.vehicles[plate]
        for key, track in list(self.tracks.items()):
            if now - track["time"] > 300:
                del self.tracks[key]
        return result

    def observe(self, plate, cam, loc, ts):
        if plate not in self.vehicles and len(self.vehicles) >= 4096:
            return self._result("ignored", "limit", plate, cam, loc, ts)
        pos = self.vehicles.setdefault(plate, Position())
        old = pos.place

        def result(status, reason):
            return self._result(status, reason, plate, cam, loc, ts, old)

        if ts < pos.watermark or (ts == pos.watermark and old and loc != old):
            return result("ignored", "late")
        pos.watermark = ts
        if pos.candidate and ts > pos.deadline:
            pos.clear_candidate()
            return result("expired", "missing_confirmation")
        if old == loc:
            pos.seen = ts
            if pos.candidate:
                pos.clear_candidate()
                return result("ignored", "returned")
            if cam in pos.evidence:
                return None
            pos.evidence.add(cam)
            return result("support", "same_location")

        if pos.candidate and loc != pos.candidate:
            pos.clear_candidate()
            return result("conflict", "competing_destination")
        if old:
            rule = self.map.routes.get((old, loc))
            if rule is None:
                return result("conflict", "forbidden_route")
            elapsed = ts - pos.seen
            if elapsed < rule[0]:
                return result("conflict", "too_fast")
            if elapsed > rule[1]:
                return result("expired", "outside_window")

        if not pos.candidate:
            pos.candidate = loc
            pos.deadline = min(ts + 30, pos.seen + rule[1]) if old else ts + 30
        if cam in pos.witnesses:
            return None
        pos.witnesses.add(cam)
        if len(pos.witnesses) < self.map.locations[loc].get("confirm", 1):
            return result("pending", "needs_camera")
        pos.place, pos.seen = loc, ts
        pos.evidence = pos.witnesses.copy()
        pos.clear_candidate()
        if not old:
            return result("observed", "initial_position")
        pos.last_move = ts
        return result("confirmed", "route")

    def feed(self, channel, data, now=None):
        """Join LPR & zone by (camera, track id), then match by validated plate."""
        now = time() if now is None else now
        if not isinstance(data, dict):
            return None
        if channel == "events" and data.get("type") in ("new", "update", "end"):
            obj = data.get("after")
            if not isinstance(obj, dict) or obj.get("false_positive") or obj.get("label") not in (
                "car", "truck", "bus", "motorcycle", "license_plate"
            ):
                return None
            raw, score = obj.get("recognized_license_plate"), obj.get("recognized_license_plate_score")
            ts = obj.get("frame_time")
        elif channel == "tracked_object_update" and data.get("type") == "lpr":
            obj = data
            raw, score, ts = obj.get("plate"), obj.get("score"), obj.get("timestamp")
        else:
            return None
        cam, uid = obj.get("camera"), obj.get("id")
        if not (_key(cam) and cam in self.map.cameras and isinstance(uid, str)
                and 0 < len(uid) <= 128 and _number(ts) and now - 300 <= ts <= now + 5):
            return None
        key = cam, uid
        if key not in self.tracks and len(self.tracks) >= 4096:
            del self.tracks[next(iter(self.tracks))]
        track = self.tracks.setdefault(key, {"time": ts, "plate": "", "zone_time": -1})
        if track.get("blocked") or ts < track["time"] - 30:
            return None
        track["time"] = max(ts, track["time"])
        if (isinstance(raw, str) and raw.isascii() and len(raw) <= 20
                and _number(score) and .85 <= score <= 1):
            plate = raw.upper().replace(" ", "").replace("-", "")
            if PLATE.fullmatch(plate):
                if track["plate"] and track["plate"] != plate:
                    track["blocked"] = True
                    return self._result("conflict", "plate_changed", track["plate"], cam, "", ts)
                track["plate"] = plate
        if channel == "events":
            if ts <= track["zone_time"]:
                return None
            zones = obj.get("current_zones")
            if not isinstance(zones, list) or not all(isinstance(z, str) for z in zones):
                return None
            mapping = self.map.cameras[cam]["zones"]
            places = {mapping[z] for z in zones if z in mapping}
            track["zone_time"] = ts
            track["place"] = places.pop() if len(places) == 1 else ""
        if not track.get("place") or not track["plate"]:
            return None
        if abs(ts - track["zone_time"]) > 30 or track.get("used") == track["zone_time"]:
            return None
        track["used"] = track["zone_time"]
        return self.observe(track["plate"], cam, track["place"], track["zone_time"])
