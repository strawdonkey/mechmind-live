#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if (( EUID != 0 )); then exec sudo bash ./update.sh; fi
app=/opt/mechmind-mcp
py=/ai/odysseus-native/venv/bin/python
systemctl is-active --quiet mechmind-diary.timer
[[ -d $app && -x $py ]]
runuser -u odysseus -- "$py" -I -c "from mcp.server.fastmcp import FastMCP; from mcp.types import ToolAnnotations; from PIL import Image,ImageDraw,ImageFont"
backup=$(mktemp -d /opt/mechmind-mcp-backup.XXXXXXXX)
echo "Backup $backup"
cp -a "$app"/*.py "$backup/"
if [[ -f $app/frigate.host ]]; then cp -a "$app/frigate.host" "$backup/"; fi
rollback() {
    trap - ERR INT TERM
    cp -a "$backup"/*.py "$app/"
    if [[ ! -e $backup/vision.py ]]; then rm -f "$app/vision.py"; fi
    if [[ ! -e $backup/probe.py ]]; then rm -f "$app/probe.py"; fi
    if [[ ! -e $backup/vision.py ]]; then rm -f /run/mechmind-mcp/images/*.json; fi
    if [[ -e $backup/frigate.host ]]; then cp -a "$backup/frigate.host" "$app/"; else rm -f "$app/frigate.host"; fi
    if [[ ! -e $backup/fleet.py ]]; then rm -f "$app/fleet.py"; fi
    systemctl restart mechmind-diary.service || true
    systemctl start mechmind-diary.timer
    echo "Update failed. Check $backup"
    exit 1
}
trap rollback ERR INT TERM
systemctl stop mechmind-diary.timer
systemctl stop mechmind-diary.service
install -m 644 fleet.py diary.py server.py check.py vision.py probe.py "$app/"
bash configure-media.sh
systemctl start mechmind-diary.service
runuser -u odysseus -- "$py" -I "$app/check.py"
systemctl start mechmind-diary.timer
trap - ERR INT TERM
echo 'MCP 7/7 OK'
