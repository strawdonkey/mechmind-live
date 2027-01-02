"""Read-only pilot for the authenticated administrator's mobile Assist."""
import re
import time
from homeassistant.components import conversation
from homeassistant.helpers import intent
from homeassistant.util import dt as dt_util
from .voice import KEY, VoiceError, today


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Workshop()])


class Workshop(conversation.ConversationEntity):
    _attr_name = "MechMind Voice"
    _attr_unique_id = "mechmind_voice_agent"
    supported_languages = ["sv", "sv-SE"]

    async def _async_handle_message(self, user_input, chat_log):
        text = user_input.text.strip()
        uid = user_input.context.user_id
        user = await self.hass.auth.async_get_user(uid) if uid else None
        bridge = self.hass.data[KEY]
        if not user or not user.is_admin:
            answer = "Teststudion kräver en inloggad administratör."
        elif re.search(r"\b(hur många|passager|dagens trafik|vilka bilar|fordonsloggen)\b",text,re.I):
            answer = today(self.hass,text)
        else:
            try:
                result = await bridge.call("suggest",{"text":text,"model":"qwen3.8:27b"})
                count = len(result["tasks"])
                if count:
                    item = dict(text=text,result=result,created=dt_util.now().isoformat())
                    pair = bridge.inbox[uid] = (time.monotonic(),item)
                    def expire():
                        if bridge.inbox.get(uid) is pair:
                            bridge.inbox.pop(uid,None)
                    self.hass.loop.call_later(1800,expire)
                    answer = f"{count} förslag. Välj Hämta från Assist i Voice inom 30 minuter. Endast senaste omgången finns kvar."
                else:
                    answer = "Ingen tydlig uppgift. Be mig skapa en uppgift eller fråga hur många bilar som körde in idag."
            except VoiceError as exc:
                answer = str(exc)
        response = intent.IntentResponse(language=user_input.language)
        response.async_set_speech(answer)
        return conversation.ConversationResult(response=response, conversation_id=user_input.conversation_id)
