import assert from "node:assert/strict";
import { PLAIN, parseArgs, partnerLink } from "./partner-link.mjs";

assert.equal(partnerLink({ pt: "123456", ct: "masjid-01" }).url, `${PLAIN}?pt=123456&ct=masjid-01&mt=8`);
for (const input of [{}, { ct: "masjid-01" }, { pt: "123456" }]) {
  const result = partnerLink(input);
  assert.equal(result.url, PLAIN);
  assert.ok(result.warning);
}
for (const bad of [{ pt: "12a" }, { pt: "" }, { ct: "a b" }, { ct: "x&pt=1" }, { ct: "مسجد" }, { ct: "a".repeat(41) }]) assert.throws(() => partnerLink(bad), JSON.stringify(bad));
assert.deepEqual(parseArgs(["--pt", "1", "--ct", "a"]), { pt: "1", ct: "a" });
assert.throws(() => parseArgs(["--x", "1"]));
assert.throws(() => parseArgs(["--pt"]));
console.log("partner-link: نجح");
