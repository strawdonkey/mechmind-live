#!/usr/bin/env python3
"""Optional read-only Linux NIC telemetry publisher for MechMind Live.

Counts bytes received/sent per interface; reports throughput in Mbit/s and
byte counters in GiB. Published as HA MQTT Discovery entities, without
machine-specific hostnames, IP addresses, or credentials in source control.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import threading
import time
from pathlib import Path


DEFAULT_TOPIC = "mechmind/live/telemetry/ai"
INTERFACE_RE = re.compile(r"^[a-zA-Z0-9_.:-]{1,32}$")
METRICS = {
    "rx_mbps": ("Hämtning", "Mbit/s", "measurement", "mdi:download-network"),
    "tx_mbps": ("Sändning", "Mbit/s", "measurement", "mdi:upload-network"),
    "rx_gib": ("Mottaget sedan start", "GiB", "total_increasing", "mdi:download"),
    "tx_gib": ("Skickat sedan start", "GiB", "total_increasing", "mdi:upload"),
}


def parse_net_dev(text: str) -> dict[str, tuple[int, int]]:
    """Return interface -> (rx_bytes, tx_bytes), ignoring virtual labels safely."""
    result: dict[str, tuple[int, int]] = {}
    for line in text.splitlines():
        if ":" not in line:
            continue
        iface, fields = line.rsplit(":", 1)
        iface = iface.strip()
        values = fields.split()
        if not INTERFACE_RE.fullmatch(iface) or len(values) < 16:
            continue
        try:
            rx, tx = int(values[0]), int(values[8])
        except ValueError:
            continue
        result[iface] = rx, tx
    return result


def read_counters(path: str = "/proc/net/dev") -> dict[str, tuple[int, int]]:
    return parse_net_dev(Path(path).read_text(encoding="utf-8"))


def rates(previous: tuple[int, int], current: tuple[int, int], seconds: float) -> dict[str, float]:
    """Mbit/s is observed NIC throughput, not an Internet speed test."""
    if seconds <= 0:
        raise ValueError("sample interval must be positive")
    return {
        "rx_mbps": round(max(0, current[0] - previous[0]) * 8 / seconds / 1_000_000, 3),
        "tx_mbps": round(max(0, current[1] - previous[1]) * 8 / seconds / 1_000_000, 3),
        "rx_gib": round(current[0] / (1024 ** 3), 3),
        "tx_gib": round(current[1] / (1024 ** 3), 3),
    }


def topic_for(prefix: str, iface: str) -> str:
    if not INTERFACE_RE.fullmatch(iface) or "/" in iface or "+" in iface or "#" in iface:
        raise ValueError(f"Invalid interface: {iface!r}")
    return f"{prefix.rstrip('/')}/{iface}"


def discovery(prefix: str, iface: str, device_id: str) -> list[tuple[str, dict]]:
    """HA MQTT discovery, with independent per-interface metrics and expiry."""
    stream = topic_for(prefix, iface)
    slug = re.sub(r"[^a-z0-9_]+", "_", iface.lower())
    items = []
    for field, (label, unit, state_class, icon) in METRICS.items():
        unique = f"mechmind_{device_id}_{slug}_{field}"
        config = {
            "name": f"{iface} {label}",
            "unique_id": unique,
            "state_topic": stream,
            "value_template": "{{ value_json." + field + " }}",
            "availability_topic": prefix.rstrip("/") + "/status",
            "payload_available": "online",
            "payload_not_available": "offline",
            "unit_of_measurement": unit,
            "state_class": state_class,
            "icon": icon,
            "expire_after": 60,
            "device": {
                "identifiers": [f"mechmind_{device_id}"],
                "name": "MechMind AI-server",
                "manufacturer": "MechMind",
                "model": "Linux network telemetry",
            },
        }
        items.append((f"homeassistant/sensor/{unique}/config", config))
    return items


def selected_interfaces(configured: list[str], counters: dict[str, tuple[int, int]]) -> list[str]:
    """Use explicit NIC list where multiple cards are installed, avoid Docker NICs."""
    if configured:
        for iface in configured:
            topic_for(DEFAULT_TOPIC, iface)
        return list(dict.fromkeys(configured))
    return sorted(iface for iface in counters if (Path("/sys/class/net") / iface / "device").exists())


def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Publish read-only network telemetry to HA via MQTT")
    p.add_argument("--interface", dest="interfaces", action="append", default=[], help="Physical NIC name, repeatable; default: detected physical NICs")
    p.add_argument("--interval", type=float, default=15, help="Sample time in seconds (default: 15)")
    p.add_argument("--topic", default=os.getenv("MM_TELEMETRY_TOPIC", DEFAULT_TOPIC))
    p.add_argument("--device-id", default=os.getenv("MM_TELEMETRY_DEVICE_ID", "ai_server"))
    p.add_argument("--mqtt-host", default=os.getenv("MM_MQTT_HOST"))
    p.add_argument("--mqtt-port", type=int, default=int(os.getenv("MM_MQTT_PORT", "1883")))
    p.add_argument("--mqtt-username", default=os.getenv("MM_MQTT_USERNAME", ""))
    p.add_argument("--mqtt-password-file", default=os.getenv("MM_MQTT_PASSWORD_FILE", ""))
    p.add_argument("--mqtt-tls", action="store_true", default=os.getenv("MM_MQTT_TLS", "false").lower() == "true")
    return p.parse_args(argv)


def run(args):
    if not args.mqtt_host:
        raise ValueError("MM_MQTT_HOST or --mqtt-host is required")
    if not 1 <= args.interval <= 300:
        raise ValueError("interval must be 1..300 seconds")
    if not re.fullmatch(r"[a-z0-9_-]{1,32}", args.device_id):
        raise ValueError("device-id must contain lowercase letters, numbers, - or _")
    if not re.fullmatch(r"[A-Za-z0-9_/-]{1,128}", args.topic):
        raise ValueError("topic must be a simple MQTT path")
    try:
        import paho.mqtt.client as mqtt
    except ImportError as exc:
        raise RuntimeError("Install paho-mqtt in a virtual environment") from exc

    secret = Path(args.mqtt_password_file).read_text(encoding="utf-8").rstrip("\r\n") if args.mqtt_password_file else None
    if args.mqtt_username and secret is None:
        raise ValueError("Set MM_MQTT_PASSWORD_FILE when using a username")
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"mechmind-{args.device_id}-net")
    if args.mqtt_username:
        client.username_pw_set(args.mqtt_username, secret)
    if args.mqtt_tls:
        client.tls_set()  # system trust store; no insecure certificate bypass
    status_topic = args.topic.rstrip("/") + "/status"
    client.will_set(status_topic, "offline", qos=1, retain=True)
    ready = threading.Event()
    known_interfaces: set[str] = set()

    def on_connect(cli, userdata, flags, reason_code, properties):
        if reason_code != 0:
            print(f"MQTT connection refused: {reason_code}", file=sys.stderr)
            return
        cli.publish(status_topic, "online", qos=1, retain=True)
        for iface in sorted(known_interfaces):
            for topic, doc in discovery(args.topic, iface, args.device_id):
                cli.publish(topic, json.dumps(doc, ensure_ascii=False), qos=1, retain=True)
        ready.set()

    def on_disconnect(cli, userdata, flags, reason_code, properties):
        ready.clear()

    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.connect(args.mqtt_host, args.mqtt_port, keepalive=45)
    client.loop_start()
    try:
        if not ready.wait(15):
            raise RuntimeError("MQTT broker did not accept connection within 15 seconds")
        previous = read_counters()
        interfaces = selected_interfaces(args.interfaces, previous)
        if not interfaces:
            raise RuntimeError("No physical network interfaces found; use --interface")
        for iface in interfaces:
            if iface not in previous:
                raise RuntimeError(f"Interface {iface} missing from /proc/net/dev")
            known_interfaces.add(iface)
            for topic, doc in discovery(args.topic, iface, args.device_id):
                client.publish(topic, json.dumps(doc, ensure_ascii=False), qos=1, retain=True)
        t0 = time.monotonic()
        while True:
            time.sleep(args.interval)
            current = read_counters()
            t1 = time.monotonic()
            for iface in interfaces:
                if iface not in current:
                    continue
                if ready.is_set():
                    value = rates(previous.get(iface, current[iface]), current[iface], t1 - t0)
                    value.update(interface=iface, sampled_at=int(time.time()))
                    client.publish(topic_for(args.topic, iface), json.dumps(value, separators=(",", ":")), qos=0, retain=False)
            previous, t0 = current, t1
    except KeyboardInterrupt:
        pass
    finally:
        if ready.is_set():
            client.publish(status_topic, "offline", qos=1, retain=True).wait_for_publish(timeout=3)
        client.disconnect()
        client.loop_stop()


if __name__ == "__main__":
    try:
        run(parse_args())
    except (OSError, ValueError, RuntimeError) as err:
        print(f"Network monitor: {err}", file=sys.stderr)
        sys.exit(1)
