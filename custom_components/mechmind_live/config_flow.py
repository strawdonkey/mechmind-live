"""One config entry for each camera."""

import voluptuous as vol
from homeassistant import config_entries

from . import DOMAIN
from .tracker import valid_config

FORM = vol.Schema({
    vol.Required("prefix", default="frigate"): str,
    vol.Required("camera"): str,
    vol.Required("outside", default="gate_outside"): str,
    vol.Required("inside", default="gate_inside"): str,
    vol.Required("include_plate", default=False): bool,
})


class MechMindLiveFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input is not None:
            if valid_config(user_input):
                await self.async_set_unique_id(
                    f"{user_input['prefix']}:{user_input['camera']}"
                )
                self._abort_if_unique_id_configured()
                return self.async_create_entry(
                    title=f"MechMind Live · {user_input['camera']}", data=user_input
                )
            errors["base"] = "invalid_names"
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(FORM, user_input),
            errors=errors,
        )
