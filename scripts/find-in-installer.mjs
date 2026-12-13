import { readFileSync } from "node:fs";
const src = readFileSync("install.sh", "utf8");
const lines = src.split("\n");
const needles = ["setup.mjs", "chmod 600", ".env\" ", "ENV_FILE", "ASSISTANT_BEARER", "systemctl --user enable"];
for (const needle of needles) {
  console.log(`--- ${needle}`);
  lines.forEach((line, i) => {
    if (line.includes(needle)) console.log(`${i + 1}: ${line.trim().slice(0, 130)}`);
  });
}
