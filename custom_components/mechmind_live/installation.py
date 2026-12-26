"""Validate a customer profile. No connections or passwords in Home Assistant."""
from base64 import b64encode
from ipaddress import ip_address
import json
import zlib
from uuid import uuid4
from pathlib import Path
import re
from textwrap import indent
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def local(name):
    if not name or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,150}", name):
        return False
    try:
        addr = ip_address(name)
        return addr.version == 4 and addr.is_private and not (
            addr.is_loopback or addr.is_unspecified or addr.is_link_local
            or addr.is_reserved or addr.is_multicast
        )
    except ValueError:
        return bool(re.search("[a-zA-Z]", name)) and (
            "." not in name or name.endswith((".local", ".lan", ".internal", ".home.arpa"))
        ) and name.lower() != "localhost"


def profile(fields, time_zone):
    def field(key, label, pattern):
        value = fields.get(key, "")
        if not isinstance(value, str) or not re.fullmatch(pattern, value.strip()):
            raise ValueError(f"Kontrollera {label}.")
        return value.strip()

    def origin(key, label):
        value = field(key, label, r"https?://[a-zA-Z0-9_.-]+(:[0-9]{1,5})?/?")
        info = urlsplit(value)
        if not local(info.hostname) or info.port == 0:
            raise ValueError(f"Ange en lokal adress för {label} med protokoll och eventuell port.")
        return value.rstrip("/")

    def count(key, label, low, high):
        value = int(field(key, label, "[0-9]{1,5}"))
        if not low <= value <= high:
            raise ValueError(f"Kontrollera {label} ({low}–{high}).")
        return value

    word = r"[a-zA-Z0-9_-]{1,80}"
    data = dict(
        name=field("name", "anläggning", r"[\w .&()/-]{1,60}"),
        camera=field("camera", "kamera", word),
        outside=field("outside", "yttre zon", word),
        inside=field("inside", "inre zon", word),
        width=count("width", "bildbredd", 128, 16384),
        height=count("height", "bildhöjd", 96, 16384),
        prefix=field("prefix", "MQTT-prefix", r"[\w-]{1,64}(/[\w-]{1,64}){0,3}"),
        broker=field("broker", "MQTT-värd", r"[a-zA-Z0-9_.-]{1,150}"),
        port=count("port", "MQTT-port", 1, 65535),
        network=field("network", "Docker-nät", r"(?:[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79})?"),
        storage=fields.get("storage","local"),
        thumbnails=fields.get("thumbnails",True) is True,
        mode=fields.get("mode","zones"),
        tls=fields.get("tls") is True,
        sync_app=fields.get("sync_app") is True,
        api=origin("api", "Frigates interna API"),
        web=origin("web", "Frigates webbgränssnitt"),
        hours=count("hours", "påminnelse i timmar", 1, 8760),
        days=count("days", "loggtid i dygn", 1, 365),
        ai=fields.get("ai") is True,
        frames=0,
        time_zone=time_zone,
        revision=uuid4().hex,
    )
    if data["mode"] not in ("zones","gate") or data["storage"] not in ("local","nas"):
        raise ValueError("Kontrollera läge och lagring.")
    if data["storage"]=="nas":
        data["mount"]=field("mount", "monteringspunkt", r"/(?:mnt|media|srv)(?:/[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,79}){1,8}")
        data["archive_name"]=field("archive_name", "arkivnamn", r"[a-zA-Z0-9_-]{1,48}")
    if not local(data["broker"]):
        raise ValueError("Ange en lokal MQTT-värd.")
    if data["inside"] == data["outside"]:
        raise ValueError("Välj två olika zoner i Frigate.")
    data['min_score']=count('min_score','LPR-gräns',1,100) if 'min_score' in fields else 85
    extra=field('witnesses','bekräftande kameror',r'[a-zA-Z0-9_, -]{0,1600}')
    data['witnesses']=[v.strip() for v in extra.split(',') if v.strip()]
    if (len(data['witnesses'])>20 or data['camera'] in data['witnesses']
            or any(not re.fullmatch(word,v) for v in data['witnesses'])):
        raise ValueError('Ange högst 20 andra kamera-ID:n.')
    data['motion_in']=field('motion_in','riktning',r'left_to_right|right_to_left|')
    if data["ai"]:
        data.update(
            ollama=origin("ollama", "Ollama"),
            model=field("model", "modell", r"[\w./:-]{1,120}"),
            focus=field("focus", "analysönskemål", r"[^\x00-\x1f]{0,240}"),
            frames=count("frames", "bildlagring i dygn", 0, data["days"]),
        )
        if "cloud" in data["model"].lower():
            raise ValueError("Välj en lokalt installerad modell.")
    try:
        ZoneInfo(time_zone)
    except (ValueError, ZoneInfoNotFoundError) as exc:
        raise ValueError("Kontrollera tidszonen i Home Assistant.") from exc
    return data


def compose(data):
    """Only embed the shipped program. Form values cannot inject YAML or code."""
    source = Path(__file__).with_name("worker.txt").read_text(encoding="utf-8")
    config = b64encode(json.dumps(data, ensure_ascii=True).encode()).decode("ascii")
    # Avoid the kernel size limit on a single argv entry.
    packed = b64encode(zlib.compress(source.encode(), 9)).decode()
    program = ("import base64,zlib\nexec(compile(zlib.decompress(base64.b64decode("
               + repr(packed) + ")), 'worker.txt', 'exec'))")
    stack = """services:
  storage:
    image: ghcr.io/blakeblackshear/frigate:stable
    network_mode: none
    user: "0:65534"
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    volumes: ["logdata:/store"]
    entrypoint: ["python3", "-B", "-c"]
    command:
      - |
        import os
        os.umask(0o007)
        os.makedirs('/store/vehicles', mode=0o770, exist_ok=True)
        os.chmod('/store/vehicles', 0o770)
  worker:
    image: ghcr.io/blakeblackshear/frigate:stable
    restart: unless-stopped
    user: "65534:65534"
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    depends_on:
      storage:
        condition: service_completed_successfully
    networks: [camera]
    volumes: ["logdata:/store"]
    tmpfs: ["/tmp:rw,noexec,nosuid,size=192m"]
    environment:
      HOME: /tmp
      OPENBLAS_NUM_THREADS: "1"
      OPENCV_FFMPEG_THREADS: "2"
      PYTHONIOENCODING: utf-8
      MM_MQTT_USER: "${MM_MQTT_USER:?Set MM_MQTT_USER}"
      MM_MQTT_PASSWORD: "${MM_MQTT_PASSWORD:?Set MM_MQTT_PASSWORD}"
      MM_PROFILE: "%s"
    healthcheck:
      test: ["CMD", "python3", "-B", "-c", "import time,os,sys; p='/tmp/mqtt-ok'; sys.exit(0 if os.path.isfile(p) and time.time()-os.stat(p).st_mtime < 35 else 1)"]
      interval: 20s
      timeout: 5s
      start_period: 60s
      retries: 3
    logging:
      driver: json-file
      options: {max-size: "2m", max-file: "2"}
    entrypoint: ["python3", "-u", "-B", "-c"]
    command:
      - |
%s
networks:
  camera:
    external: true
    name: %s
volumes:
  logdata: {}
""" % (config, indent(program, "        "), json.dumps(data["network"]))

    if not data["network"]:
        stack = stack.replace("    networks: [camera]\n","")
        stack = stack[:stack.index("\nnetworks:")] + "\nvolumes:\n  logdata: {}\n"
    if data.get("storage")=="nas":
        stack = stack.replace('    volumes: ["logdata:/store"]\n    tmpfs:', """
    volumes:
      - logdata:/store
      - type: bind
        source: %s
        target: /archive
        bind:
          create_host_path: false
    tmpfs:""" % json.dumps(data["mount"]))
    return stack
