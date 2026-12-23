#!/usr/bin/env bash
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export PATH="$work:$PATH" TEMPLATE=9000 VMID=321 STORAGE=pool BRIDGE=vmbr0 SSH_PUB="$work/key.pub"
ssh-keygen -q -t ed25519 -N '' -f "$work/key"
cat >"$work/qm" <<'MOCK'
#!/bin/bash
if [[ $1 == config ]]; then printf 'template: 1\nide2: pool:vm-9000-cloudinit,media=cdrom\n'; else echo "$1" >>"$SSH_PUB.calls"; fi
MOCK
echo 'echo "pool dir active"' >"$work/pvesm"
echo 'echo "${EXISTING:-[]}"' >"$work/pvesh"
echo true >"$work/ip"
chmod +x "$work"/{qm,pvesm,pvesh,ip}
ops/proxmox.sh
if ops/proxmox.sh --apply maak-322; then exit 1; fi
if EXISTING='[{"vmid":321}]' ops/proxmox.sh --apply maak-321; then exit 1; fi
test ! -e "$SSH_PUB.calls"
IPCONFIG=ip=192.0.2.12/24,gw=192.0.2.1 ops/proxmox.sh --apply maak-321
diff -u <(printf 'clone\nset\nstart\n') "$SSH_PUB.calls"
echo "OK Proxmox plan, confirmation, collision and initial clone"
