#!/bin/bash
set -euo pipefail
app=/opt/mechmind-mcp
ip=$(docker inspect frigate --format '{{range .NetworkSettings.Networks}}{{println .IPAddress}}{{end}}' | awk 'NF && !seen++{print $1}')
[[ $ip =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "No Frigate Docker IPv4"; exit 1; }
printf '%s\n' "$ip" > "$app/frigate.host"
chmod 644 "$app/frigate.host"
