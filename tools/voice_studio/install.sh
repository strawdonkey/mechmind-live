#!/bin/bash
# New, isolated installation. Re-running for the same address keeps credentials and CA.
set -euo pipefail
cd "$(dirname "$0")"
[[ $EUID = 0 ]] || { echo "sudo bash install.sh <LAN-IP>"; exit 1; }
ip=${1:-}
python3 - "$ip" <<'PY'
import ipaddress,sys
ip=ipaddress.IPv4Address(sys.argv[1])
if not any(ip in ipaddress.ip_network(n) for n in ("10.0.0.0/8","172.16.0.0/12","192.168.0.0/16")):
    raise SystemExit("Use a private IPv4 address")
PY
ip -o -4 addr show | awk '{print $4}' | cut -d/ -f1 | grep -Fx "$ip" >/dev/null || { echo "IP is not assigned to this server"; exit 1; }
mountpoint -q /ai || { echo "/ai is not mounted"; exit 1; }
app=/opt/mechmind-voice
disk=/ai/mechmind-voice
conf=/etc/mechmind-voice
units=/etc/systemd/system
if [[ ! -f $conf/owned ]]; then
    for f in "$app" "$disk" "$conf" "$units"/mechmind-voice{,-model}.service; do
        if [[ -e "$f" || -L "$f" ]]; then echo "Existing path $f, stopping"; exit 1; fi
    done
    if getent passwd mmvoice >/dev/null || getent group mmvoice >/dev/null; then echo 'User/group mmvoice exists'; exit 1; fi
    if ss -H -ltn 'sport = :7443' | grep -q .; then echo 'Port 7443 occupied'; exit 1; fi
else
    grep -Fx "VOICE_IP=$ip" "$conf/owned" >/dev/null || { echo 'Different IP, existing certificates unchanged'; exit 1; }
fi
if [[ ! -e /usr/bin/espeak-ng || ! -e /usr/bin/ffmpeg || ! -e /usr/bin/openssl || ! -e /usr/bin/curl ]] || ! dpkg-query -W -f='${Status}' python3-venv 2>/dev/null | grep -q 'install ok installed'; then
    apt-get update
    apt-get install -y --no-install-recommends python3-venv ffmpeg openssl curl ca-certificates espeak-ng
fi
if [[ ! -f $conf/owned ]]; then
    useradd --system --user-group --home-dir "$disk/state" --no-create-home --shell /usr/sbin/nologin mmvoice
    install -d -m 755 "$conf"
    echo "VOICE_IP=$ip" > "$conf/owned"
fi
install -d -m 755 "$disk" "$app" "$app/static"
install -d -o mmvoice -g mmvoice -m 700 "$disk/state" "$disk/runtime"
if [[ ! -f $conf/config ]]; then
    (umask 077; printf 'VOICE_IP=%s\nVOICE_HOST=%s:7443\nVOICE_PASSWORD=%s\n' "$ip" "$ip" "$(openssl rand -hex 12)" > "$conf/config")
fi
if [[ ! -e $conf/server.key ]]; then bash cert.sh "$conf" "$ip"; fi
chown root:mmvoice "$conf/server.key"
chmod 640 "$conf/server.key"
if [[ -f $app/app.py ]]; then
    backup=$(mktemp -d /opt/mechmind-voice-backup.XXXXXXXX)
    cp -a "$app" "$conf" "$units"/mechmind-voice*.service "$backup/"
    echo "Backup $backup"
fi
install -m 644 requirements.txt "$app/"
asvoice(){
  runuser -u mmvoice -- env HOME="$disk/state" UV_PYTHON_INSTALL_DIR="$disk/runtime/python" UV_CACHE_DIR="$disk/runtime/cache" "$@"
}
(
 cd "$app"
 asvoice /usr/bin/python3 -m venv "$disk/runtime/bootstrap"
 asvoice "$disk/runtime/bootstrap/bin/python" -m pip install -q --disable-pip-version-check 'uv>=0.9,<1'
 uv=$disk/runtime/bootstrap/bin/uv
 if [[ ! -x $disk/runtime/venv/bin/python ]]; then
    asvoice "$uv" venv --python 3.12 --managed-python "$disk/runtime/venv"
 fi
 asvoice "$uv" pip install --python "$disk/runtime/venv/bin/python" -r requirements.txt
 asvoice "$disk/runtime/venv/bin/python" -I -c 'import uvicorn,fastapi,faster_whisper,httpx,ctranslate2'
)
if [[ ! -e $disk/venv ]]; then ln -s "$disk/runtime/venv" "$disk/venv"; fi
install -m 644 app.py prepare.py selftest.py "$app/"
install -m 644 static/{index.html,voice.js,voice.css} "$app/static/"
install -m 644 mechmind-voice{,-model}.service "$units/"
systemctl daemon-reload
systemctl enable mechmind-voice.service mechmind-voice-model.service
systemctl restart mechmind-voice.service
systemctl start --no-block mechmind-voice-model.service
for i in {1..25}; do
    code=$(curl --noproxy '*' -s --cacert "$conf/ca.crt" --max-time 2 -o /dev/null -w '%{http_code}' "https://$ip:7443/" || true)
    [[ "$code" == 401 ]] && break
    sleep 1
done
if [[ "$code" != 401 ]]; then journalctl -u mechmind-voice -n 16 --no-pager; exit 1; fi
python3 - "$conf" <<'PY'
import sys,pathlib,ssl,http.client,base64,json
p=pathlib.Path(sys.argv[1])
cfg=dict(line.split('=',1) for line in (p/'config').read_text().splitlines())
c=http.client.HTTPSConnection(cfg['VOICE_IP'],7443,timeout=10,context=ssl.create_default_context(cafile=str(p/'ca.crt')))
c.request('GET','/api/status',headers={'Authorization':'Basic '+base64.b64encode(('voice:'+cfg['VOICE_PASSWORD']).encode()).decode()})
r=c.getresponse()
if r.status!=200: raise SystemExit('Login check failed')
print('VOICE HTTPS OK',json.loads(r.read()))
PY
echo "https://$ip:7443/  |  Användare voice"
echo 'Visa lösenord privat med sudo sed -n "s/^VOICE_PASSWORD=//p" /etc/mechmind-voice/config'
echo 'Whisper hämtas i bakgrunden. Kontrollera med systemctl status mechmind-voice-model --no-pager'
openssl x509 -in "$conf/ca.crt" -noout -fingerprint -sha256
