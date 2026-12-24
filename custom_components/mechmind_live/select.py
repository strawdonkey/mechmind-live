"""Select a synthetic scenario."""
from homeassistant.components.select import SelectEntity

from .flow_entity import FlowEntity



async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Scenario(entry, "scenario", "Scenario", "map-marker-path")])


class Scenario(FlowEntity, SelectEntity):
    @property
    def options(self):
        return list(self.state_data.scenarios)

    @property
    def current_option(self):
        return self.state_data.scenario

    async def async_select_option(self, option):
        if option in self.options:
            self.state_data.scenario = option
            self.state_data.reset()
