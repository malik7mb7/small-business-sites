import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { encodeQr, qrSvg, qrCapacity } from "../src/qr.mjs";

const fixtures = JSON.parse(readFileSync(new URL("./fixtures/qr.json", import.meta.url), "utf8"));
const rows = (qr) => qr.modules.map((r) => r.map((m) => (m ? "1" : "0")).join(""));

test("matrices equal an independent encoder for every version, level and mask", () => {
  assert.ok(fixtures.length >= 50);
  assert.equal(new Set(fixtures.map((f) => `${f.version}${f.level}`)).size, 40);
  assert.equal(new Set(fixtures.map((f) => f.mask)).size, 8);
  for (const f of fixtures) {
    const qr = encodeQr(f.text, { level: f.level, version: f.version, mask: f.mask });
    assert.deepEqual(rows(qr), f.rows, `${f.level} v${f.version} mask ${f.mask} ${f.text.slice(0, 20)}`);
  }
});

test("picks the smallest version that fits", () => {
  assert.equal(encodeQr("a".repeat(14)).version, 1);
  assert.equal(encodeQr("a".repeat(15)).version, 2);
});

test("capacity is the limit", () => {
  for (const level of ["L", "M", "Q", "H"]) {
    const n = qrCapacity(level);
    assert.equal(encodeQr("a".repeat(n), { level }).version, 10);
    assert.throws(() => encodeQr("a".repeat(n + 1), { level }), /too long/);
  }
});

test("rejects bad options", () => {
  assert.throws(() => encodeQr("a", { level: "X" }), RangeError);
  assert.throws(() => encodeQr("a", { level: "toString" }), RangeError);
  assert.throws(() => encodeQr("a", { mask: 8 }), RangeError);
  assert.throws(() => encodeQr("a", { version: 11 }), RangeError);
  assert.throws(() => encodeQr("a".repeat(100), { version: 1 }), RangeError);
});

test("SVG has a quiet zone and an escaped label", () => {
  const svg = qrSvg("https://example.com/", { label: '"<x>&' });
  const { size } = encodeQr("https://example.com/");
  assert.match(svg, new RegExp(`viewBox="0 0 ${size + 8} ${size + 8}"`));
  assert.ok(!svg.includes("<x>"));
  assert.match(svg, /aria-label="&#34;&#60;x&#62;&#38;"/);
});
