"""Local simulation controls only."""
from homeassistant.components.button import ButtonEntity

from .flow_entity import FlowEntity


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([
        Control(entry, "run", "Kör hela scenariot", "play-circle"),
        Control(entry, "step", "Nästa observation", "skip-next"),
        Control(entry, "reset", "Nollställ test", "restore"),
    ])


class Control(FlowEntity, ButtonEntity):
    def __init__(self, entry, key, label, icon):
        super().__init__(entry, key, label, icon)
        self.action = key

    async def async_press(self):
        if self.action == "reset":
            self.state_data.reset()
        else:
            self.state_data.advance(all_steps=self.action == "run")
