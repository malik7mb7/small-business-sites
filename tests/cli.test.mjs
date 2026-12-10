import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { main } from "../bin/build.mjs";

const landing = fileURLToPath(new URL("../examples/landing.json", import.meta.url));
const run = (argv) => {
  const lines = [];
  const out = { log: (s) => lines.push(s), error: (s) => lines.push(s) };
  return { code: main(argv, out), text: lines.join("\n") };
};
const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sbs-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test("builds into a new folder and builds again over its own output", (t) => {
  const out = join(temp(t), "site");
  assert.equal(run([landing, "--out", out]).code, 0);
  assert.ok(existsSync(join(out, "en", "index.html")));
  assert.equal(run(["--out", out, landing]).code, 0);
});

test("does not write into a folder with other files", (t) => {
  const dir = temp(t);
  writeFileSync(join(dir, "index.html"), "mine");
  const result = run([landing, "--out", dir]);
  assert.equal(result.code, 1);
  assert.match(result.text, /not empty/);
  assert.equal(readFileSync(join(dir, "index.html"), "utf8"), "mine");
});

test("reports bad data, bad JSON and bad arguments", (t) => {
  const dir = temp(t);
  const file = join(dir, "data.json");
  const out = join(dir, "out");
  writeFileSync(file, '\ufeff{"template":"landing","business":{}}');
  const bad = run([file, "--out", out]);
  assert.equal(bad.code, 1);
  assert.match(bad.text, /business\.name/);
  writeFileSync(file, "{");
  assert.match(run([file, "--out", out]).text, /Cannot read/);
  assert.equal(run([join(dir, "none.json"), "--out", out]).code, 1);
  assert.ok(!existsSync(out));
  for (const argv of [[], [file], [file, "--out"], [file, file, "--out", out], ["--x", "--out", out]]) assert.equal(run(argv).code, 2);
  assert.equal(run(["--help"]).code, 0);
});
