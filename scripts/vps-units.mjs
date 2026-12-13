// Install + activate systemd user units for iva on the VPS.
import { execFileSync } from "node:child_process";
const KEY = `${process.env.USERPROFILE}/.ssh/gigaflow/id_rsa`;
const remote = `
set -e
export XDG_RUNTIME_DIR=/run/user/$(id -u iva)
runuser -u iva -- bash -lc '
  cd ~/iva
  node bin/iva.mjs _install-units
  node bin/iva.mjs _activate-units
  systemctl --user daemon-reload
  sleep 2
  systemctl --user list-units "iva*" --no-pager --plain | head -8
  echo ===
  systemctl --user status iva.service --no-pager -n 3 | head -12
'
`;
console.log(execFileSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", "root@48.103.239.38", "bash -s"], { input: remote, encoding: "utf8", timeout: 180_000 }));
