"""One Frigate camera, two zones. Standard library only, no network or disk."""

from dataclasses import dataclass
import math
import re
from time import monotonic

PLATE = re.compile(r"[A-Z]{3}[0-9]{2}[0-9A-Z]", re.ASCII)
NAME = re.compile(r"[a-zA-Z0-9_-]{1,80}")


def valid_config(data):
    """Allow an explicit MQTT namespace and two distinct Frigate zones."""
    prefix = data.get("prefix")
    names = [data.get(k) for k in ("camera", "outside", "inside")]
    return (
        isinstance(prefix, str) and 0 < len(prefix) <= 128
        and all(NAME.fullmatch(p) for p in prefix.split("/"))
        and all(isinstance(n, str) and NAME.fullmatch(n) for n in names)
        and names[1] != names[2]
    )


@dataclass
class Track:
    created: float
    zone: str = ""
    frame: float = -1
    direction: str = ""
    plate: str = ""
    ambiguous: bool = False
    emitted: bool = False


class Tracker:
    """Emit at most one passage per ID within a bounded local tracking window."""

    def __init__(self, camera, outside, inside, clock=monotonic):
        self.camera, self.outside, self.inside = camera, outside, inside
        self.clock = clock
        self.tracks = {}

    def expire(self):
        now = self.clock()
        for key in list(self.tracks):
            if now - self.tracks[key].created >= 300:
                del self.tracks[key]

    def feed(self, channel, data):
        if not isinstance(data, dict):
            return None
        if channel == "events" and data.get("type") in ("new", "update", "end"):
            obj = data.get("after")
            if not isinstance(obj, dict) or obj.get("label") not in (
                "car", "truck", "bus", "motorcycle", "license_plate"
            ) or obj.get("false_positive"):
                return None
            plate = obj.get("recognized_license_plate")
            score = obj.get("recognized_license_plate_score")
        elif channel == "tracked_object_update" and data.get("type") == "lpr":
            obj = data
            plate, score = obj.get("plate"), obj.get("score")
        else:
            return None
        key = obj.get("id")
        if (obj.get("camera") != self.camera or not isinstance(key, str)
                or not 1 <= len(key) <= 128):
            return None
        self.expire()
        if key not in self.tracks and len(self.tracks) >= 512:
            del self.tracks[next(iter(self.tracks))]
        track = self.tracks.setdefault(key, Track(self.clock()))
        if track.emitted or track.ambiguous:
            return None
        if (isinstance(plate, str) and plate.isascii() and len(plate) <= 20
                and type(score) in (float, int) and 0.85 <= score <= 1):
            normalized = plate.upper().replace(" ", "").replace("-", "")
            if PLATE.fullmatch(normalized):
                if track.plate and track.plate != normalized:
                    track.ambiguous = True
                    return None
                track.plate = normalized
        if channel == "events":
            zones, ts = obj.get("current_zones"), obj.get("frame_time")
            if (isinstance(zones, list) and type(ts) in (int, float)
                    and 0 <= ts < 1e12 and math.isfinite(ts) and ts > track.frame):
                track.frame = ts
                if (self.outside in zones) != (self.inside in zones):
                    zone = self.outside if self.outside in zones else self.inside
                    if track.zone and zone != track.zone:
                        if track.direction:
                            track.ambiguous = True
                            return None
                        track.direction = "in" if zone == self.inside else "out"
                    track.zone = zone
        if track.direction and track.plate:
            track.emitted = True
            return {"camera": self.camera, "direction": track.direction,
                    "plate": track.plate, "source_id": key, "frame_time": track.frame}
        return None
