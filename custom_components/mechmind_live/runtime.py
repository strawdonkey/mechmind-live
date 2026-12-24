"""Isolated simulation session and site event processor."""
from collections import deque
from time import time

from .flows import Flow
from .scenarios import DEFAULT, SCENARIOS, packet


class Session:
    def __init__(self, schema, simulation, notify):
        self.schema = schema
        self.simulation = simulation
        self.notify = notify
        self.scenarios = dict(SCENARIOS)
        if schema.get("simulation"):
            self.scenarios["Egen sekvens"] = schema["simulation"]
        self.scenario = DEFAULT
        self.listeners = set()
        self.reset()

    def update(self):
        for callback in list(self.listeners):
            callback()

    def reset(self):
        self.flow = Flow(self.schema)
        self.step = 0
        self.start = int(time())
        self.history = deque(maxlen=20)
        self.latest = {}
        self.update()

    def record(self, result):
        if not result:
            return
        self.latest = result
        self.history.appendleft(result)
        self.notify(result)
        self.update()

    def advance(self, all_steps=False):
        if not self.simulation:
            return
        seq = self.scenarios[self.scenario]
        if all_steps or self.step >= len(seq):
            self.reset()
        while self.step < len(seq):
            if self.scenario == "Egen sekvens":
                sec, cam, zone, plate = seq[self.step]
                msg = packet((sec, 1, plate), self.step, self.start)
                msg["after"].update(camera=cam, current_zones=[zone])
            else:
                msg = packet(seq[self.step], self.step, self.start)
            self.step += 1
            obj = msg["after"]
            result = self.flow.feed("events", msg, now=obj["frame_time"])
            if not result:
                result = {"status": "ignored", "reason": "no_match",
                          "camera": obj["camera"], "plate": "", "position": "",
                          "timestamp": obj["frame_time"]}
                self.flow.counts["ignored"] += 1
            self.record(result)
            if not all_steps:
                break
