#!/bin/bash
set -euo pipefail
umask 077
cd "$1"
ip=$2
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
openssl req -new -x509 -nodes -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 \
    -days 390 -sha256 -keyout "$tmp/ca.key" -out "$tmp/ca.crt" \
    -subj '/CN=MechMind Voice Local CA' \
    -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' \
    -addext 'keyUsage=critical,keyCertSign,cRLSign'
openssl req -new -nodes -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 \
    -keyout "$tmp/server.key" -out "$tmp/server.csr" -subj "/CN=$ip"
printf 'subjectAltName=IP:%s\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\n' "$ip" > "$tmp/ext"
openssl x509 -req -in "$tmp/server.csr" -CA "$tmp/ca.crt" -CAkey "$tmp/ca.key" -CAcreateserial \
    -days 365 -sha256 -out "$tmp/server.crt" -extfile "$tmp/ext"
openssl verify -verify_ip "$ip" -CAfile "$tmp/ca.crt" "$tmp/server.crt"
install -m 644 "$tmp/ca.crt" ca.crt
openssl x509 -in ca.crt -outform DER -out MechMind-Voice.crt
chmod 644 MechMind-Voice.crt
install -m 644 "$tmp/server.crt" server.crt
install -m 600 "$tmp/server.key" server.key
