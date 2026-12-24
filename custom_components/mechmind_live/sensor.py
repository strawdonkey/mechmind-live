"""Display direction and the passage count for this session."""

from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback

from . import PASSAGE


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([PassageSensor(entry)])


class PassageSensor(SensorEntity):
    _attr_should_poll = False
    _attr_icon = "mdi:car-arrow-right"

    def __init__(self, entry):
        self._entry_id = entry.entry_id
        self._attr_unique_id = f"{entry.entry_id}_direction"
        self._attr_name = f"MechMind Live {entry.data['camera']}"
        self._attr_native_value = None
        self._attr_extra_state_attributes = {"in_count": 0, "out_count": 0}

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(self.hass.bus.async_listen(PASSAGE, self._on_passage))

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
