"""Offline demo. No Home Assistant, broker or camera needed."""
from pathlib import Path
import sys
import json

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "custom_components/mechmind_live"))
from tracker import Tracker


def demo():
    tracker = Tracker("gate", "outside", "inside")
    for idx, zones in enumerate([("outside", "inside"), ("inside", "outside")]):
        obj = {"camera": "gate", "id": f"demo-{idx}"}
        tracker.feed("tracked_object_update", {
            **obj, "type": "lpr", "plate": "ABC123", "score": .96
        })
        for i, zone in enumerate(zones):
            result = tracker.feed("events", {"type": "update", "after": {
                **obj, "label": "car", "frame_time": 100 + idx * 60 + i,
                "current_zones": [zone]
            }})
            if result:
                yield result


if __name__ == "__main__":
    for event in demo():
        print(json.dumps(event))
