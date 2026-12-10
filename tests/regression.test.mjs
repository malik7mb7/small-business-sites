import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { validate, MAX_PRICE } from "../src/validate.mjs";
import { buildSite } from "../src/build.mjs";
import { stylesheet } from "../src/styles.mjs";
import { readableUrl } from "../src/links.mjs";
import { clampQuantity } from "../src/order.mjs";
import { encodeQr, qrSvg } from "../src/qr.mjs";
import { example } from "./helpers.mjs";

const failsWith = (name, change, field, message) => {
  const data = example(name);
  change(data);
  assert.throws(() => validate(data), (err) => err.name === "DataError" && err.field === field && message.test(err.message));
};

test("the white table card keeps black links and focus ring in dark mode", () => {
  const rule = stylesheet("#8c2f1b").match(/\.card-page\{([^}]*)\}/)[1];
  assert.match(rule, /--accent:#000;/);
  assert.match(rule, /--ink:#000;/);
});

test("contact.country must be a text", () => {
  for (const bad of [962, ["JO"], { toString: null }, null, true]) {
    failsWith("landing", (d) => { d.contact.country = bad; }, "contact.country", /must be one of/);
  }
});

test("line separators and texts that show nothing are refused", () => {
  for (const bad of ["a\u2028b", "a\u2029b", "\u200b", "\u200c\u200d", "\u2060 \u200e", "\u00ad", "\u3164", "\u2800", "\u064e"]) {
    failsWith("landing", (d) => { d.business.name.en = bad; }, "business.name.en", /./);
  }
  // A joiner inside a word or an emoji is fine.
  const data = example("landing");
  data.business.name.en = "A\u200cB";
  assert.doesNotThrow(() => validate(data));
});

test("a plain text on a two-language site and a numeric phone say what to write", () => {
  failsWith("landing", (d) => { d.business.name = "x"; }, "business.name", /one text for each language, like \{"ar": "\.\.\.", "en"/);
  for (const key of ["phone", "whatsapp"]) {
    failsWith("landing", (d) => { d.contact[key] = 962790000000; }, `contact.${key}`, /write it in quotes/);
  }
});

test("Arabic addresses are shown as words and encoded in the QR code", () => {
  const data = example("menu");
  data.url = "https://example.com/قائمة/";
  const encoded = "https://example.com/%D9%82%D8%A7%D8%A6%D9%85%D8%A9/";
  const files = buildSite(data);
  assert.equal(files.get("qr.svg"), qrSvg(encoded, { label: data.business.name.ar }) + "\n");
  assert.ok(encodeQr(encoded).version > encodeQr("https://example.com/abcde/").version);
  for (const name of ["index.html", "table-card.html"]) {
    assert.ok(files.get(name).includes("<bdi>قائمة</bdi>"), name);
    assert.ok(!files.get(name).includes("example.com/%D9%82"), name);
  }
});

test("decoding an address never reveals hidden or structural characters", () => {
  for (const run of ["%E2%80%AE", "%E2%80%8B", "%20", "%2F", "%3F", "%23", "%25", "%00", "%FF"]) {
    assert.equal(readableUrl(`https://example.com/a${run}b`), `https://example.com/a${run}b`);
  }
  assert.equal(readableUrl("https://example.com/%3Cb%3E"), "https://example.com/<b>");
  const data = example("menu");
  data.url = "https://example.com/%3Cscript%3E";
  assert.ok(!buildSite(data).get("index.html").includes("<script"));
});

test("quantities may be typed in Arabic-Indic or Persian digits", () => {
  assert.deepEqual(["٣", "١٢", "۷", "٢٫٩", "٥٠٠"].map(clampQuantity), [3, 12, 7, 2, 99]);
  const page = buildSite(example("catalogue")).get("index.html");
  assert.match(page, /<input type="text" value="0" inputmode="numeric"/);
  assert.doesNotMatch(page, /type="number"/);
});

test("the largest allowed order is still an exact integer", () => {
  assert.ok(MAX_PRICE * 99 * 30 * 100 <= Number.MAX_SAFE_INTEGER);
  const data = example("menu");
  data.sections[0].items[0].price = "10000000";
  assert.equal(validate(data).sections[0].items[0].price, MAX_PRICE);
  failsWith("menu", (d) => { d.sections[0].items[0].price = "10000000.001"; }, "sections[0].items[0].price", /larger than/);
});

test("source files hold no invisible characters", () => {
  const root = new URL("../", import.meta.url);
  for (const folder of ["src/", "src/templates/", "bin/", "tests/", "scripts/"]) {
    for (const name of readdirSync(new URL(folder, root)).filter((n) => /\.(mjs|js)$/.test(n))) {
      const text = readFileSync(new URL(folder + name, root), "utf8");
      assert.doesNotMatch(text, /[\p{Cf}\p{Zl}\p{Zp}]/u, folder + name);
    }
  }
});
