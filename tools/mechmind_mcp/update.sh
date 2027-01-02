#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if (( EUID != 0 )); then exec sudo bash ./update.sh; fi
app=/opt/mechmind-mcp
py=/ai/odysseus-native/venv/bin/python
systemctl is-active --quiet mechmind-diary.timer
[[ -d $app && -x $py ]]
runuser -u odysseus -- "$py" -I -c "from mcp.server.fastmcp import FastMCP; from mcp.types import ToolAnnotations"
backup=$(mktemp -d /opt/mechmind-mcp-backup.XXXXXXXX)
echo "Backup $backup"
cp -a "$app"/*.py "$backup/"
rollback() {
    trap - ERR INT TERM
    cp -a "$backup"/*.py "$app/"
    if [[ ! -e $backup/fleet.py ]]; then rm -f "$app/fleet.py"; fi
    systemctl restart mechmind-diary.service || true
    systemctl start mechmind-diary.timer
    echo "Update failed. Check $backup"
    exit 1
}
trap rollback ERR INT TERM
systemctl stop mechmind-diary.timer
systemctl stop mechmind-diary.service
install -m 644 fleet.py diary.py server.py check.py "$app/"
systemctl start mechmind-diary.service
runuser -u odysseus -- "$py" -I "$app/check.py"
systemctl start mechmind-diary.timer
trap - ERR INT TERM
echo 'MCP 6/6 OK'
