#!/bin/bash
cd "$(dirname "$0")" || exit 1
(
  set -eu
  app=/opt/mechmind-mcp
  backup=$(sudo mktemp -d /opt/mechmind-mcp-backup.XXXXXXXX)
  echo "Backup $backup"
  sudo cp -a "$app"/{diary,server,check}.py "$backup/"
  sudo install -m 644 diary.py server.py check.py "$app/"
  sudo -u odysseus -H /ai/odysseus-native/venv/bin/python -I "$app/check.py" || {
    sudo cp -a "$backup"/{diary,server,check}.py "$app/"
    exit 1
  }
)

