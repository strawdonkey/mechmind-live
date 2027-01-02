"""Non-destructive check of installed production endpoints, no recordings retained."""
import base64
import http.client
import json
from pathlib import Path
import ssl
import subprocess
import sys

conf=Path("/etc/mechmind-voice")
cfg=dict(line.split("=",1) for line in (conf/"config").read_text().splitlines())
headers={"Authorization":"Basic "+base64.b64encode(("voice:"+cfg["VOICE_PASSWORD"]).encode()).decode(),
         "X-MechMind-Voice":"1"}


def send(path, body=None):
    con=http.client.HTTPSConnection(cfg["VOICE_IP"],7443,timeout=300,
                                  context=ssl.create_default_context(cafile=str(conf/"ca.crt")))
    try:
        con.request("GET" if body is None else "POST","/api/"+path,body,headers)
        r=con.getresponse()
        data=json.loads(r.read())
        if r.status!=200:
            raise SystemExit(data.get("detail",str(r.status)))
        return data
    finally:
        con.close()


status=send("status")
print("HTTPS OK",status,flush=True)
if status["busy"]:
    raise SystemExit("Vänta tills pågående analys är klar.")
if "qwen3.8:27b" not in status["models"]:
    raise SystemExit("Qwen 27B saknas i Ollama.")
if status["whisper"]!="klar":
    raise SystemExit("Whisper är ännu inte klar. Kör om kontrollen när modellen har laddats ned.")
audio=subprocess.check_output(["/usr/bin/espeak-ng","-v","sv","-s","135","--stdout",
                               "Beställ nya däck. Påminn Tim att kontrollera lyft två."])
result=send("speech",audio)
print("Whisper:",result["text"],flush=True)
text="ABC 123, beställ däck. WR 589, boka på Tim imorgon. Glöm inte extraljusen på J-bils Vito."
for test in (result["text"],text):
    response=send("suggest",json.dumps({"text":test,"model":"qwen3.8:27b"}))
    if response["status"]!="draft" or not response["tasks"] or any(t["ticket_id"] is not None for t in response["tasks"]):
        raise SystemExit("Utkastet är ofullständigt.")
    print("Förslag:",json.dumps(response["tasks"],ensure_ascii=False),flush=True)
print("VOICE API OK · kontrollera själv namn och antal i utkasten")
