"""Whisper via native Assist PCM streams."""
import io
import wave
from homeassistant.components import stt
from .voice import KEY, VoiceError


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Whisper()])


class Whisper(stt.SpeechToTextEntity):
    _attr_name = "MechMind Whisper"
    _attr_unique_id = "mechmind_voice_whisper"
    supported_languages = ["sv", "sv-SE"]
    supported_formats = [stt.AudioFormats.WAV]
    supported_codecs = [stt.AudioCodecs.PCM]
    supported_bit_rates = [stt.AudioBitRates.BITRATE_16]
    supported_sample_rates = [stt.AudioSampleRates.SAMPLERATE_16000]
    supported_channels = [stt.AudioChannels.CHANNEL_MONO]

    async def async_process_audio_stream(self, metadata, stream):
        error = stt.SpeechResult(None, stt.SpeechResultState.ERROR)
        data = io.BytesIO()
        with wave.open(data,"wb") as writer:
            writer.setparams((1,2,16000,0,"NONE",""))
            async for chunk in stream:
                if data.tell()+len(chunk)>9600044:
                    return error
                writer.writeframesraw(chunk)
        try:
            result = await self.hass.data[KEY].call("speech",data.getvalue())
        except VoiceError:
            return error
        return stt.SpeechResult(result["text"],stt.SpeechResultState.SUCCESS)
