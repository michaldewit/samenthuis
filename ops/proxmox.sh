#!/usr/bin/env bash
# Lokaal op de Proxmox-node. Bron is een eigen, vertrouwd cloud-init-template.
set -euo pipefail
: "${TEMPLATE:?}" "${VMID:?}" "${STORAGE:?}" "${BRIDGE:?}" "${SSH_PUB:?}"
IPCONFIG=${IPCONFIG:-ip=dhcp}
[[ $TEMPLATE =~ ^[1-9][0-9]{2,8}$ && $VMID =~ ^[1-9][0-9]{2,8}$ && $VMID != "$TEMPLATE" ]]
[[ $STORAGE =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ && $BRIDGE =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ ]]
python3 - "$IPCONFIG" <<'PY'
import ipaddress, sys
s = sys.argv[1]
if s != 'ip=dhcp':
    ip, gw = s.split(',gw=')
    if not ip.startswith('ip=') or '/' not in ip: sys.exit(2)
    addr = ipaddress.IPv4Interface(ip[3:])
    if ipaddress.IPv4Address(gw) not in addr.network: sys.exit(2)
PY
ssh-keygen -lf "$SSH_PUB" >/dev/null
pvesh get /cluster/resources --type vm --output-format json | python3 -c '
import json,sys
if any(str(v["vmid"])==sys.argv[1] for v in json.load(sys.stdin)):
    sys.exit("VMID bestaat al. Geen wijzigingen.")' "$VMID"
config=$(qm config "$TEMPLATE")
grep -qx 'template: 1' <<<"$config"
grep -Eq '^(ide|scsi|sata)[0-9]+: .*cloudinit' <<<"$config"
pvesm status --storage "$STORAGE" --content images | awk -v s="$STORAGE" '$1==s && $3=="active"{ok=1} END{exit !ok}'
ip link show dev "$BRIDGE" >/dev/null
echo "Volledige kloon $TEMPLATE naar $VMID op $STORAGE via $BRIDGE ($IPCONFIG), 2 cores, 2048 MiB"
case "${1:---plan}" in
  --plan) exit 0 ;;
  --apply) [[ ${2:-} == "maak-$VMID" ]] || exit 2 ;;
  *) exit 2 ;;
esac
qm clone "$TEMPLATE" "$VMID" --name "samenthuis-$VMID" --full 1 --storage "$STORAGE"
qm set "$VMID" --cores 2 --memory 2048 --onboot 1 --net0 "virtio,bridge=$BRIDGE,firewall=1" \
  --ipconfig0 "$IPCONFIG" --ciuser beheer --sshkeys "$SSH_PUB" --ciupgrade 1
qm start "$VMID"
