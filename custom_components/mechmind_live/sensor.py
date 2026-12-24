"""Display direction and the passage count for this session."""

from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback

from . import event_name, TEST_PASSAGE
from .flow_entity import FlowEntity



async def async_setup_entry(hass, entry, async_add_entities):
    if entry.data.get("mode") in ("demo", "site"):
        fields = [
            ("position", "Senaste position", "map-marker"),
            ("status", "Flödesstatus", "list-status"),
            ("confirmed", "Bekräftade förflyttningar", "check-circle-outline"),
            ("conflict", "Konflikter", "alert-circle-outline"),
            ("camera", "Senaste kamera", "cctv"),
        ]
        if entry.runtime_data.simulation:
            fields.append(("steps", "Simuleringssteg", "counter"))
        async_add_entities([FlowSensor(entry, *field) for field in fields])
        return
    async_add_entities([PassageSensor(entry)])


class PassageSensor(SensorEntity):
    _attr_should_poll = False
    _attr_icon = "mdi:car-arrow-right"

    def __init__(self, entry):
        self._entry_id = entry.entry_id
        self._event = event_name(entry.data["prefix"])
        self._attr_unique_id = f"{entry.entry_id}_direction"
        self._attr_name = f"MechMind Live {entry.data['camera']}"
        if self._event == TEST_PASSAGE:
            self._attr_name += " TEST"
        self._attr_native_value = None
        self._attr_extra_state_attributes = {"in_count": 0, "out_count": 0}

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(self.hass.bus.async_listen(self._event, self._on_passage))

    @callback
    def _on_passage(self, event):
        if event.data.get("entry_id") != self._entry_id:
            return
        direction = event.data.get("direction")
        if direction not in ("in", "out"):
            return
        self._attr_native_value = direction
        key = direction + "_count"
        attrs = self._attr_extra_state_attributes
        self._attr_extra_state_attributes = {**attrs, key: attrs[key] + 1}
        self.async_write_ha_state()


class FlowSensor(FlowEntity, SensorEntity):
    def __init__(self, entry, key, label, icon):
        super().__init__(entry, key, label, icon)
        self.field = key

    @property
    def native_value(self):
        s = self.state_data
        if self.field == "steps":
            return f"{s.step} / {len(s.scenarios[s.scenario])}"
        if self.field in s.flow.counts:
            return s.flow.counts[self.field]
        return s.latest.get(self.field) or "—"

    @property
    def extra_state_attributes(self):
        s = self.state_data
        if self.field != "status":
            return None
        attrs = {"reason": s.latest.get("reason", ""), "counts": dict(s.flow.counts),
                 "cameras": s.latest.get("cameras", []),
                 "observed": s.latest.get("observed", ""),
                 "witnesses": s.latest.get("witnesses", [])}
        if s.simulation:
            attrs["history"] = list(s.history)
            attrs["positions"] = {p: v.place for p, v in s.flow.vehicles.items()}
        return attrs
