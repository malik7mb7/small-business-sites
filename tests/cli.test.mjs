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

test("--out=<folder> works like --out <folder>", (t) => {
  const out = join(temp(t), "site");
  const result = run([landing, `--out=${out}`]);
  assert.equal(result.code, 0, result.text);
  assert.ok(existsSync(join(out, "en", "index.html")));
});

test("--version prints the version from package.json; --help works anywhere; usage errors say what is wrong", () => {
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const v = run(["--version"]);
  assert.equal(v.code, 0);
  assert.equal(v.text, version);
  for (const argv of [["--help"], ["-h"], [landing, "--help"], [landing, "--out", "x", "-h"]]) {
    const h = run(argv);
    assert.equal(h.code, 0, argv.join(" "));
    assert.match(h.text, /Usage: node bin\/build\.mjs/);
    assert.match(h.text, /--version/);
  }
  assert.match(run(["--outx", "y", landing]).text, /Unknown option/);
  assert.match(run([landing]).text, /--out <folder> is missing/);
  assert.match(run([landing, landing, "--out", "x"]).text, /exactly one data file/);
  assert.equal(run(["--out", "--version"]).code, 2);
});
