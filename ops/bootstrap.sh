#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ $EUID == 0 && ${1:-} == --install && -s ${2:-} ]]
for tool in docker python3 openssl cosign tailscale systemctl flock curl; do command -v "$tool"; done
docker compose version
docker info >/dev/null
openssl pkey -pubin -in "$2" -noout
key=$(realpath "$2")
cd "$(dirname "$0")"
root=/srv/samenthuis
if [[ -e $root ]]; then
  cmp "$key" "$root/cosign.pub"
  for file in deploy.py manifest.py stateful-update.sh compose.example.yaml; do
    cmp "$file" "/opt/samenthuis/$file"
  done
  for unit in samenthuis.{service,timer}; do cmp "$unit" "/etc/systemd/system/$unit"; done
  echo "Al ingericht. Controleer systemctl status samenthuis.timer."
  exit 0
fi
for entry in /opt/samenthuis /etc/systemd/system/samenthuis.{timer,service}; do test ! -e "$entry"; done
install -d -m 700 "$root" /opt/samenthuis
install -m 600 "$key" "$root/cosign.pub"
install -m 600 deploy.py manifest.py stateful-update.sh compose.example.yaml /opt/samenthuis/
install -m 644 samenthuis.{timer,service} /etc/systemd/system/
systemctl daemon-reload
echo "Ingericht. Timer blijft uit."
