import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "../src/validate.mjs";
import { example, NAMES } from "./helpers.mjs";

const fails = (name, change, field) => {
  const data = example(name);
  change(data);
  assert.throws(() => validate(data), (err) => err.name === "DataError" && err.field === field, `expected an error at ${field}`);
};

test("every example is valid", () => {
  for (const name of NAMES) assert.equal(validate(example(name)).template, name);
});

test("unknown keys and wrong shapes name the field", () => {
  assert.throws(() => validate(null), /data/);
  fails("landing", (d) => { d.template = "shop"; }, "template");
  fails("landing", (d) => { d.titel = "x"; }, "data");
  fails("landing", (d) => { d.business.nmae = "x"; }, "business");
  fails("landing", (d) => { d.sections = []; }, "data");
  fails("landing", (d) => { d.demo = "false"; }, "demo");
  fails("landing", (d) => { d.languages = ["ar", "ar"]; }, "languages");
  fails("landing", (d) => { d.languages = ["fr"]; }, "languages");
  fails("landing", (d) => { delete d.business.name.en; }, "business.name.en");
  fails("landing", (d) => { d.business.name = "نص"; }, "business.name");
  fails("landing", (d) => { d.highlights[0].price = "3"; }, "highlights[0]");
  fails("site", (d) => { delete d.business.about; }, "business.about");
  fails("site", (d) => { d.services = []; }, "services");
  fails("site", (d) => { delete d.currency; }, "services[0].price");
  fails("menu", (d) => { d.sections[0].items = []; }, "sections[0].items");
  fails("catalogue", (d) => { delete d.contact.whatsapp; }, "contact.whatsapp");
});

test("one language may use plain texts", () => {
  const data = example("landing");
  data.languages = ["en"];
  data.business.name = "Plain";
  assert.deepEqual(validate(data).business.name, { en: "Plain" });
});

test("hidden characters, line breaks and long texts are refused", () => {
  for (const bad of ["a\u202eb", "a\u2066b", "a\u0000b", "a\tb", "a\nb", "a\ud800b", "   ", "x".repeat(61)]) {
    fails("landing", (d) => { d.business.name.en = bad; }, "business.name.en");
  }
  const data = example("site");
  data.business.about.en = "one\r\n\r\ntwo";
  assert.equal(validate(data).business.about.en, "one\n\ntwo");
});

test("prices become whole numbers of the smallest unit", () => {
  const data = example("menu");
  const items = data.sections[0].items;
  items[0].price = "2.5";
  items[1].price = 3;
  items[2].price = "١.٢٥٠";
  items[3].price = "١٫٥";
  assert.deepEqual(validate(data).sections[0].items.slice(0, 4).map((i) => i.price), [2500, 3000, 1250, 1500]);
  for (const bad of ["-1", "1.2345", "1,5", "abc", "", 1e21, NaN, true, null, "1e3"]) {
    fails("menu", (d) => { d.sections[0].items[0].price = bad; }, "sections[0].items[0].price");
  }
  fails("menu", (d) => { d.currency = "XXX"; }, "currency");
  fails("menu", (d) => { d.currency = "toString"; }, "currency");
  fails("menu", (d) => { d.currency = "USD"; d.sections[0].items[0].price = "1.500"; }, "sections[0].items[0].price");
});

test("phone numbers", () => {
  const data = example("landing");
  data.contact.whatsapp = "079 000 0000";
  data.contact.phone = "+962 6 000 0000"; // a landline
  const out = validate(data);
  assert.equal(out.contact.whatsapp.e164, "+962790000000");
  assert.equal(out.contact.whatsapp.display, "+962 79 000 0000");
  assert.equal(out.contact.phone.e164, "+96260000000");
  data.contact.whatsapp = "+44 7000 000000"; // outside the countries with known patterns
  assert.equal(validate(data).contact.whatsapp.e164, "+447000000000");
  for (const bad of ["+962 6 000 0000", "12345", "+962790000000?text=x", "javascript:1"]) {
    fails("landing", (d) => { d.contact.whatsapp = bad; }, "contact.whatsapp");
  }
  fails("landing", (d) => { delete d.contact.country; d.contact.phone = "079 000 0000"; }, "contact.phone");
  fails("landing", (d) => { d.contact.country = "XX"; }, "contact.country");
});

test("links and email", () => {
  for (const bad of ["javascript:alert(1)", "http://example.com", "data:text/html,x", "//example.com", "https://user:pw@example.com",
    "https://example.com@evil.example", "https://localhost/", "https://exa mple.com", "https:\\\\example.com", "https://example.com/\n", 5]) {
    fails("landing", (d) => { d.contact.mapUrl = bad; }, "contact.mapUrl");
  }
  fails("site", (d) => { d.contact.links[0].url = "vbscript:x"; }, "contact.links[0].url");
  fails("menu", (d) => { d.url = "https://example.com/" + "a".repeat(300); }, "url");
  fails("menu", (d) => { delete d.url; }, "url");
  for (const bad of ["a@b.com?bcc=x@y.com", "a b@c.com", "a@b", "<a@b.com>"]) {
    fails("landing", (d) => { d.contact.email = bad; }, "contact.email");
  }
});

test("theme colour and hours", () => {
  fails("landing", (d) => { d.theme.color = "red;}body{display:none"; }, "theme.color");
  fails("landing", (d) => { d.hours[0].from = "9:00"; }, "hours[0].from");
  fails("landing", (d) => { d.hours[0].to = ["21:00"]; }, "hours[0].to");
  fails("landing", (d) => { d.hours[1].from = "09:00"; }, "hours[1]");
});
