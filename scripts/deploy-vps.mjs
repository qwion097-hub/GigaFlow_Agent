// VPS deploy helper: uploads the local installer and drives it over SSH.
// Run: node scripts/deploy-vps.mjs upload|start|tail|fixlf|clean
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const KEY = `${process.env.USERPROFILE}/.ssh/gigaflow/id_rsa`;
const HOST = "root@48.103.239.38";
const mode = process.argv[2] ?? "tail";

const sh = (cmd, opts = {}) =>
  execFileSync("ssh", ["-i", KEY, "-o", "BatchMode=yes", HOST, cmd], {
    encoding: "utf8",
    timeout: opts.timeout ?? 600_000,
  });

const scp = (local, remote) =>
  execFileSync("scp", ["-i", KEY, "-o", "BatchMode=yes", local, `${HOST}:${remote}`], {
    stdio: "inherit",
    timeout: 300_000,
  });

const INSTALLER = "/tmp/gf-install.sh";
const REPAIR = "/tmp/gf-repair.sh";

const toLf = (file) => {
  const s = readFileSync(file, "utf8");
  writeFileSync(file, s.replace(/\r\n/g, "\n"));
};

if (mode === "fixlf") {
  for (const f of ["install.sh", "repair.sh", "bootstrap.sh"]) toLf(f);
  console.log("local scripts converted to LF");
} else if (mode === "upload") {
  sh(`rm -f ${INSTALLER} ${REPAIR}`);
  scp("install.sh", INSTALLER);
  scp("repair.sh", REPAIR);
  sh(`chown iva:iva ${INSTALLER} ${REPAIR} && chmod 755 ${INSTALLER}`);
  console.log("uploaded");
} else if (mode === "start") {
  const out = sh(
    `runuser -u iva -- bash -c "nohup bash ${INSTALLER} --env-file ~/giga.env --skip-setup > ~/install.log 2>&1 & echo installer-started"`,
  );
  console.log(out.trim());
} else if (mode === "clean") {
  console.log(
    sh("pkill -u iva -f gf-install || true; rm -rf /home/iva/iva /home/iva/install.log; echo cleaned"),
  );
} else {
  console.log(sh("tail -n 30 /home/iva/install.log"));
}
