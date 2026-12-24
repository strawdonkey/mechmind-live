"""Common properties for a site or simulator device."""


class FlowEntity:
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, entry, key, label, icon):
        self.state_data = entry.runtime_data
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_name = label
        self._attr_icon = "mdi:" + icon
        self._attr_device_info = {
            "identifiers": {("mechmind_live", entry.entry_id)},
            "name": entry.title,
            "manufacturer": "MechMind",
            "model": "Flow simulator" if self.state_data.simulation else "Flow site",
        }

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        listener = self.async_write_ha_state
        self.state_data.listeners.add(listener)
        self.async_on_remove(lambda: self.state_data.listeners.discard(listener))
