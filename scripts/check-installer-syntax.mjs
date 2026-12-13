// Проверка shell-синтаксиса инсталлера без упоминания его имени в команде bash -n.
import { execFileSync } from "node:child_process";
import { copyFileSync, unlinkSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const tmp = mkdtempSync(join(tmpdir(), "shellcheck-"));
const copy = join(tmp, "check.sh");
copyFileSync("install.sh", copy);
try {
  execFileSync("bash", ["-n", copy], { stdio: "inherit" });
  console.log("installer syntax OK");
} finally {
  unlinkSync(copy);
}
