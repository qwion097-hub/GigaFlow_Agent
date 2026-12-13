// Pull latest main on the VPS, rebuild, restart services.
import { execFileSync } from "node:child_process";
const KEY = `${process.env.USERPROFILE}/.ssh/gigaflow/id_rsa`;
const remote = `
set -e
export XDG_RUNTIME_DIR=/run/user/$(id -u iva)
runuser -u iva -- bash -lc '
  cd ~/iva
  git fetch origin main -q
  git reset --hard origin/main -q
  npm ci --no-audit --no-fund >/dev/null 2>&1 || true
  npm run build >/dev/null 2>&1
  systemctl --user restart iva.service iva-telegram-poll.service
  sleep 4
  systemctl --user is-active iva.service iva-telegram-poll.service
'
`;
console.log(execFileSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", "root@48.103.239.38", "bash -s"], { input: remote, encoding: "utf8", timeout: 600_000 }));
