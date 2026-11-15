#!/bin/sh
# Runs before nginx starts (nginx image hook). Creates a self-signed certificate the first time;
# it lives in the "certs" volume, so it survives restarts and rebuilds.
set -eu
dir=/etc/nginx/certs
if [ ! -f "$dir/cert.pem" ]; then
  mkdir -p "$dir"
  openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
    -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
    -keyout "$dir/key.pem" -out "$dir/cert.pem" 2>/dev/null
  echo "self-signed-cert: created $dir/cert.pem"
fi
