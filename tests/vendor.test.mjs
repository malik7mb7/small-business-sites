import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseMobile, DIAL_CODES_BY_COUNTRY, MOBILE_COUNTRIES, cleanNumber, formatInternational } from "../src/phone.mjs";

// The vendored files must stay byte-for-byte equal to arabic-kit v0.1.2. Line endings are
// normalised and a leading BOM is removed, so a Windows checkout gives the same hash.
const TAG = "v0.1.2";
const HASHES = {
  "phone.js": "2ae338e613786d3fd1af80db1b1154a8fba4eb41af3bd1d26dbfb94906c8306e",
  "text.js": "2b15ee31426e1ddd2f585e987c426d65253710a714056f54512f56ab73200747",
};

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

test("src/vendor/arabic-kit holds arabic-kit v0.1.2 js/phone.js and js/text.js, unchanged", () => {
  for (const [file, hash] of Object.entries(HASHES)) {
    assert.equal(createHash("sha256").update(read(`../src/vendor/arabic-kit/${file}`)).digest("hex"), hash, file);
  }
  const readme = read("../src/vendor/arabic-kit/README.md");
  assert.match(readme, new RegExp(`tag \`${TAG}\``));
  for (const hash of Object.values(HASHES)) assert.ok(readme.includes(hash));
});

test("the dial codes agree with arabic-kit for every country", () => {
  // One made-up mobile number per country, in each country's mobile range.
  const sample = { JO: "790000001", PS: "590000001", SY: "930000001", LB: "3000001", SA: "500000001", AE: "500000001", KW: "50000001", QA: "30000001", BH: "30000001", OM: "90000001" };
  assert.deepEqual(Object.keys(DIAL_CODES_BY_COUNTRY).sort(), [...MOBILE_COUNTRIES].sort());
  for (const country of MOBILE_COUNTRIES) {
    assert.equal(parseMobile(`+${DIAL_CODES_BY_COUNTRY[country]}${sample[country]}`)?.country, country, country);
  }
});

test("the adapter keeps the behaviour the templates rely on", () => {
  assert.equal(cleanNumber("\u2066+962 (79) 000-0001\u2069"), "+962790000001");
  assert.equal(cleanNumber("٠٧٩٠٠٠٠٠٠١"), "0790000001");
  assert.equal(formatInternational(parseMobile("0790000001", { country: "JO" })), "+962 79 000 0001");
  assert.equal(parseMobile("0790000001"), null);
});
