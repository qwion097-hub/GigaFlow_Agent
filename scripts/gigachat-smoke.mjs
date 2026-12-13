// GigaChat smoke on the VPS: OAuth -> /models -> chat.
// Run: node scripts/gigachat-smoke.mjs
import { execFileSync } from "node:child_process";

const KEY = `${process.env.USERPROFILE}/.ssh/gigaflow/id_rsa`;
const HOST = "root@48.103.239.38";

const remote = `
set -e
ENV=/home/iva/iva/.env
[ -f "$ENV" ] || ENV=/home/iva/giga.env
KEY=$(grep -E '^GIGACHAT_API_KEY=' "$ENV" | cut -d= -f2-)
CERT=/home/iva/iva/certs/russian_trusted_root_ca_pem.crt
CACERT=""
[ -s "$CERT" ] && CACERT="--cacert $CERT"
echo "== OAuth"
TOKEN=$(curl -sS $CACERT -X POST 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth' \\
  -H 'Content-Type: application/x-www-form-urlencoded' -H 'Accept: application/json' \\
  -H 'RqUID: 11111111-1111-4111-8111-111111111111' \\
  -H "Authorization: Basic $KEY" \\
  --data-urlencode 'scope=GIGACHAT_API_PERS' | python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
echo "token ok: \${#TOKEN} chars"
echo "== /models"
curl -sS $CACERT 'https://api.giga.chat/v1/models' -H "Authorization: Bearer $TOKEN" | head -c 300
echo
echo "== chat"
curl -sS $CACERT 'https://api.giga.chat/v1/chat/completions' \\
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \\
  --data '{"model":"GigaChat-2-Pro","messages":[{"role":"user","content":"Ответь одним словом: жив?"}],"stream":false}' | head -c 500
echo
`;

const out = execFileSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", HOST, "bash -s"], {
  input: remote,
  encoding: "utf8",
  timeout: 120_000,
});
console.log(out);
