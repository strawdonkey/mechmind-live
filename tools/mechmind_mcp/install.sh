#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID == 0 ]] || { echo "Use sudo bash install.sh"; exit 1; }
app=/opt/mechmind-mcp
py=/ai/odysseus-native/venv/bin/python
unit=/etc/systemd/system/mechmind-diary
for f in "$app" "$unit.service" "$unit.timer" "$unit.service.d" /run/mechmind-mcp; do
    if [[ -e "$f" || -L "$f" ]]; then echo "Already exists: $f. No changes."; exit 1; fi
done
getent group odysseus >/dev/null
runuser -u odysseus -- "$py" -I -c 'from mcp.server.fastmcp import FastMCP; from mcp.types import ToolAnnotations; from PIL import Image,ImageDraw,ImageFont'
store=$(docker inspect mechmind-live-ai --format '{{range .Mounts}}{{if eq .Destination "/store"}}{{.Source}}{{end}}{{end}}')
[[ "$store" =~ ^/[a-zA-Z0-9_./-]+$ && -f "$store/vehicles/places.db" ]] || {
    echo 'Missing /store/vehicles/places.db in mechmind-live-ai'; exit 1; }
rollback() {
    systemctl disable --now mechmind-diary.timer 2>/dev/null || true
    systemctl stop mechmind-diary.service || true
    rm -f "$unit.service" "$unit.timer" "$app"/{server,diary,check,fleet,vision,probe}.py "$app/frigate.host" /run/mechmind-mcp/passages.json
    rm -f /run/mechmind-mcp/images/*.json
    rmdir /run/mechmind-mcp/images 2>/dev/null || true
    rmdir "$app" /run/mechmind-mcp 2>/dev/null || true
    systemctl daemon-reload
}
trap rollback ERR
install -d -m 755 "$app"
install -m 644 server.py diary.py check.py fleet.py vision.py probe.py "$app/"
bash configure-media.sh
install -m 644 mechmind-diary.service "$unit.service"
echo "BindReadOnlyPaths=$store/vehicles:/run/mechmind-source" >> "$unit.service"
install -m 644 mechmind-diary.timer "$unit.timer"
systemctl daemon-reload
systemctl start mechmind-diary.service || {
    journalctl -u mechmind-diary.service -n 15 --no-pager
    rollback
    exit 1
}
runuser -u odysseus -- "$py" -I "$app/check.py"
systemctl enable --now mechmind-diary.timer
trap - ERR
echo 'INSTALLATION OK'
