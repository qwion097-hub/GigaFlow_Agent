// Probe GigaChat-3-Lightning availability. Run: node scripts/gigachat-lightning.mjs
import { execFileSync } from "node:child_process";

const KEY = `${process.env.USERPROFILE}/.ssh/gigaflow/id_rsa`;
const remote = `
set -e
KEY=$(grep -E '^GIGACHAT_API_KEY=' /home/iva/iva/.env | cut -d= -f2-)
CERT=/home/iva/iva/certs/russian_trusted_root_ca_pem.crt
TOKEN=$(curl -sS --cacert "$CERT" -X POST 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth' \\
  -H 'Content-Type: application/x-www-form-urlencoded' -H 'Accept: application/json' \\
  -H 'RqUID: 22222222-2222-4222-8222-222222222222' \\
  -H "Authorization: Basic $KEY" \\
  --data-urlencode 'scope=GIGACHAT_API_PERS' | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
for M in GigaChat-3-Lightning GigaChat-3-Ultra; do
  echo "== $M"
  curl -sS --cacert "$CERT" 'https://api.giga.chat/v1/chat/completions' \\
    -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \\
    --data "{\\"model\\":\\"$M\\",\\"messages\\":[{\\"role\\":\\"user\\",\\"content\\":\\"один ток: жив?\\"}],\\"stream\\":false}" | head -c 260
  echo
done
`;
console.log(execFileSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", "root@48.103.239.38", "bash -s"], { input: remote, encoding: "utf8", timeout: 120_000 }));
