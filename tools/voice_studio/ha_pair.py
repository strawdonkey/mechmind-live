"""Print locally only. Paste into the trusted HA setup form, never a support chat."""
import json
from pathlib import Path
import sys

if not sys.stdout.isatty():
    raise SystemExit("Kör direkt i en privat SSH-terminal.")
folder = Path("/etc/mechmind-voice")
config = dict(line.split("=",1) for line in (folder/"config").read_text().splitlines() if "=" in line)
print("Privat rad till MechMind Live. Dela den aldrig i chatt.")
print(json.dumps(dict(ip=config["VOICE_IP"],password=config["VOICE_PASSWORD"],
                      ca=(folder/"ca.crt").read_text()), separators=(",",":")))
