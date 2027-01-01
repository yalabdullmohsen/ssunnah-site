// حالة الإصدار القادم متطابقة في كل الصفحات (scripts/build-upcoming.mjs).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const r = spawnSync(process.execPath, [fileURLToPath(new URL("build-upcoming.mjs", import.meta.url)), "--check"], { encoding: "utf8" });
process.stdout.write(r.stdout);
process.stderr.write(r.stderr);
process.exit(r.status);
