"""Use a separate local simulator or one MQTT entry per site."""
from copy import deepcopy
import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.selector import ObjectSelector

from . import DOMAIN
from .flows import Map
from .scenarios import workshop
from .tracker import valid_config

FORM = vol.Schema({
    vol.Required("prefix", default="frigate"): str,
    vol.Required("camera"): str,
    vol.Required("outside", default="gate_outside"): str,
    vol.Required("inside", default="gate_inside"): str,
    vol.Required("include_plate", default=False): bool,
})


def layout(data):
    return vol.Schema({vol.Required("layout", default=deepcopy(data)): ObjectSelector()})


class MechMindLiveFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return SiteOptions()

    async def async_step_user(self, user_input=None):
        return self.async_show_menu(step_id="user", menu_options=["demo", "site", "single"])

    async def async_step_demo(self, user_input=None):
        await self.async_set_unique_id("demo")
        self._abort_if_unique_id_configured()
        return self.async_create_entry(title="MechMind Live TEST", data={"mode": "demo"})

    async def async_step_site(self, user_input=None):
        errors = {}
        if user_input is not None:
            prefix = user_input["prefix"].strip()
            if valid_config(dict(camera="site", prefix=prefix, inside="b", outside="a")):
                await self.async_set_unique_id(f"site:{prefix}")
                self._abort_if_unique_id_configured()
                self._data = {**user_input, "prefix": prefix, "mode": "site"}
                return await self.async_step_map()
            errors["base"] = "invalid_names"
        form = vol.Schema({
            vol.Required("name", default="Workshop"): str,
            vol.Required("prefix", default="mechmind_test/site"): str,
            vol.Required("include_plate", default=False): bool,
        })
        return self.async_show_form(step_id="site", data_schema=form, errors=errors)

    async def async_step_map(self, user_input=None):
        errors = {}
        if user_input is not None:
            try:
                Map(user_input["layout"])
            except ValueError:
                errors["base"] = "invalid_map"
            else:
                return self.async_create_entry(title=self._data["name"], data=self._data,
                                               options=user_input)
        return self.async_show_form(step_id="map", data_schema=layout(
            user_input["layout"] if user_input else workshop()), errors=errors)

    async def async_step_single(self, user_input=None):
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
        return self.async_show_form(step_id="single",
            data_schema=self.add_suggested_values_to_schema(FORM, user_input), errors=errors)


class SiteOptions(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        if self.config_entry.data.get("mode") not in ("demo", "site"):
            return self.async_abort(reason="single")
        errors = {}
        if user_input is not None:
            try:
                Map(user_input["layout"])
            except ValueError:
                errors["base"] = "invalid_map"
            else:
                return self.async_create_entry(title="", data=user_input)
        cfg = self.config_entry.options if user_input is None else user_input
        return self.async_show_form(step_id="init", errors=errors,
                                     data_schema=layout(cfg.get("layout", workshop())))
