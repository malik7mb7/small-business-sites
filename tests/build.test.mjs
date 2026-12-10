import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildSite } from "../src/build.mjs";
import { example, NAMES } from "./helpers.mjs";

const pages = (files) => [...files].filter(([name]) => name.endsWith(".html"));
const sha = (text) => `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;

test("each template writes its pages in both languages", () => {
  const names = (n) => [...buildSite(example(n)).keys()].sort();
  assert.deepEqual(names("landing"), ["en/index.html", "index.html"]);
  assert.deepEqual(names("catalogue"), ["en/index.html", "index.html"]);
  assert.deepEqual(names("menu"), ["en/index.html", "index.html", "qr.svg", "table-card.html"]);
  assert.equal(names("site").length, 8);
});

test("direction and language are set, and the first language is at the root", () => {
  const files = buildSite(example("landing"));
  assert.match(files.get("index.html"), /<html lang="ar" dir="rtl">/);
  assert.match(files.get("en/index.html"), /<html lang="en" dir="ltr">/);
  const data = example("landing");
  data.languages = ["en", "ar"];
  assert.match(buildSite(data).get("index.html"), /<html lang="en" dir="ltr">/);
});

test("every internal link points to a file that is built", () => {
  for (const name of NAMES) {
    for (const first of [["ar", "en"], ["en", "ar"]]) {
      const files = buildSite({ ...example(name), languages: first });
      for (const [file, content] of pages(files)) {
        for (const [, href] of content.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
          if (/^(https:|#|tel:|mailto:)/.test(href)) continue;
          const target = new URL(href, `file:///site/${file}`).pathname.replace("/site/", "");
          assert.ok(files.has(target), `${name}: ${file} links to ${href}`);
        }
      }
    }
  }
});

test("pages load nothing from elsewhere and the policy matches the style and script", () => {
  for (const name of NAMES) {
    for (const demo of [true, false]) {
      for (const [file, content] of pages(buildSite({ ...example(name), demo }))) {
        assert.doesNotMatch(content, /<(img|iframe|object|embed|video|audio|source)\b|@import|<link(?![^>]*rel="icon" href="data:)/i, file);
        assert.doesNotMatch(content, /url\((?!"data:)/, file);
        assert.doesNotMatch(content, /<script\s[^>]*src=/i, file);
        assert.doesNotMatch(content.replace(/<script>[\s\S]*?<\/script>/g, ""), /<[^>]+\s(style|on[a-z]+)=/i, file);
        const csp = content.match(/Content-Security-Policy" content="([^"]*)"/)[1];
        assert.match(csp, /default-src 'none'/);
        assert.doesNotMatch(csp, /unsafe/);
        assert.ok(csp.includes(`style-src ${sha(content.match(/<style>([\s\S]*?)<\/style>/)[1])}`), file);
        const script = content.match(/<script>([\s\S]*?)<\/script>/);
        if (script) assert.ok(csp.includes(`script-src ${sha(script[1])}`), file);
        else assert.doesNotMatch(csp, /script-src/);
      }
    }
  }
});

test("business data is escaped everywhere", () => {
  const evil = `"><script>alert(1)</script>'&`;
  const poison = (value) => {
    if (Array.isArray(value)) return value.map(poison);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === "ar" || k === "en" ? evil : poison(v)]));
    }
    return value;
  };
  for (const name of NAMES) {
    for (const [file, content] of pages(buildSite(poison(example(name))))) {
      assert.ok(!content.includes("<script>alert"), `${name}/${file}`);
      assert.ok(!content.includes(evil), `${name}/${file}`);
      assert.equal(content.match(/<script/g)?.length ?? 0, name === "catalogue" ? 1 : 0, `${name}/${file}`);
    }
  }
});

test("a link with markup characters stays inside its attribute", () => {
  const data = example("site");
  data.demo = false;
  data.contact.mapUrl = `https://example.com/a?x="><b>&y='`;
  const content = buildSite(data).get("contact.html");
  assert.ok(!content.includes('"><b>'));
});

test("demo pages link to no number or address; real pages do", () => {
  for (const name of NAMES) {
    for (const [file, content] of pages(buildSite(example(name)))) {
      assert.doesNotMatch(content, /href="(tel:|mailto:|https:\/\/wa\.me\/\d)/, `${name}/${file}`);
    }
  }
  const real = buildSite({ ...example("landing"), demo: false }).get("index.html");
  assert.match(real, /href="tel:\+962790000000"/);
  assert.match(real, /href="mailto:hello@example.com"/);
  assert.match(real, /href="https:\/\/wa\.me\/962790000000"/);
  assert.doesNotMatch(real, /class="demo"/);
  const shop = buildSite({ ...example("catalogue"), demo: false }).get("index.html");
  assert.match(shop, /data-number="962790000000"/);
  assert.match(buildSite(example("catalogue")).get("index.html"), /data-number=""/);
});

test("the menu shows its address, its QR code and a table card", () => {
  const files = buildSite(example("menu"));
  assert.match(files.get("qr.svg"), /^<svg /);
  assert.match(files.get("table-card.html"), /Scan to see the menu/);
  assert.match(files.get("table-card.html"), /امسح الرمز لعرض القائمة/);
  assert.match(files.get("en/index.html"), /href="\.\.\/table-card\.html"/);
});

test("a menu or catalogue shows the about text when there is one", () => {
  for (const name of ["menu", "catalogue"]) {
    const data = example(name);
    data.business.about = { ar: "نبذة قصيرة", en: "A short story" };
    assert.match(buildSite(data).get("en/index.html"), /<div class="lead"><p>A short story<\/p><\/div>/);
  }
});

test("a demo table card says that it is a demo", () => {
  assert.match(buildSite(example("menu")).get("table-card.html"), /Demo: this business/);
  assert.doesNotMatch(buildSite({ ...example("menu"), demo: false }).get("table-card.html"), /Demo:/);
});

test("the site marks the current page", () => {
  const files = buildSite(example("site"));
  assert.match(files.get("about.html"), /href="about\.html" aria-current="page"/);
  assert.equal(files.get("about.html").match(/ aria-current="page"/g).length, 1);
});
