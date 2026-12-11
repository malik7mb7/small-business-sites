// Check a data file and turn it into clean values. Every error names the field.

import { safeUrl, safeEmail } from "./links.mjs";
import { parseMobile, cleanNumber, formatInternational, toLatinDigits, DIAL_CODES, MOBILE_COUNTRIES, DIRECTION_MARKS } from "./phone.mjs";
import { qrCapacity } from "./qr.mjs";

export class DataError extends Error {
  constructor(field, problem) {
    super(`${field}: ${problem}`);
    this.name = "DataError";
    this.field = field;
  }
}

export const TEMPLATES = Object.freeze(["landing", "menu", "catalogue", "site"]);
export const LANGUAGES = Object.freeze(["ar", "en"]);

export const CURRENCIES = Object.freeze({
  JOD: { decimals: 3, ar: "د.أ" },
  KWD: { decimals: 3, ar: "د.ك" },
  BHD: { decimals: 3, ar: "د.ب" },
  OMR: { decimals: 3, ar: "ر.ع" },
  SAR: { decimals: 2, ar: "ر.س" },
  AED: { decimals: 2, ar: "د.إ" },
  QAR: { decimals: 2, ar: "ر.ق" },
  EGP: { decimals: 2, ar: "ج.م" },
  ILS: { decimals: 2, ar: "شيكل" },
  SYP: { decimals: 2, ar: "ل.س" },
  LBP: { decimals: 2, ar: "ل.ل" },
  USD: { decimals: 2, ar: "دولار" },
  EUR: { decimals: 2, ar: "يورو" },
});

const COMMON = ["template", "languages", "demo", "theme", "business", "contact", "hours"];
const EXTRA = {
  landing: ["highlights"],
  menu: ["url", "currency", "sections"],
  catalogue: ["currency", "sections"],
  site: ["highlights", "services", "currency"],
};

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function object(value, field, allowed) {
  if (!isObject(value)) throw new DataError(field, "must be an object { }");
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) throw new DataError(field, `unknown key "${key}". Allowed: ${allowed.join(", ")}`);
  }
  return value;
}

function list(value, field, { min = 0, max = 100 } = {}) {
  if (!Array.isArray(value)) throw new DataError(field, "must be a list [ ]");
  if (value.length < min || value.length > max) throw new DataError(field, `must have ${min} to ${max} entries`);
  return value;
}

// Control characters and direction overrides can hide or reorder what a reader sees.
const FORBIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]|\p{Surrogate}/u;
// Characters that show nothing on their own: spaces, format characters, marks and fillers.
const INVISIBLE = /[\s\p{Default_Ignorable_Code_Point}\p{Cf}\p{Z}\p{M}\u2800]/gu;

function text(value, field, { max = 200, multiline = false } = {}) {
  if (typeof value !== "string" || !value.replace(INVISIBLE, "")) {
    throw new DataError(field, "must be a text with at least one visible character");
  }
  const clean = value.replace(/\r\n?/g, "\n").trim();
  if (FORBIDDEN.test(clean) || (!multiline && clean.includes("\n"))) {
    throw new DataError(field, "has a control, line-separator or direction-override character, or a line break that is not allowed");
  }
  if (clean.length > max) throw new DataError(field, `is longer than ${max} characters`);
  return clean;
}

// A text in every language of the site: {"ar": "...", "en": "..."}. One-language sites may give a plain text.
function localized(value, field, languages, options) {
  if (typeof value === "string" && languages.length === 1) return { [languages[0]]: text(value, field, options) };
  if (typeof value === "string") {
    throw new DataError(field, `give one text for each language, like {${languages.map((l) => `"${l}": "..."`).join(", ")}}`);
  }
  object(value, field, LANGUAGES);
  return Object.fromEntries(languages.map((lang) => [lang, text(value[lang], `${field}.${lang}`, options)]));
}

const optional = (value, read) => (value === undefined ? null : read(value));

function link(value, field) {
  const url = safeUrl(value);
  if (!url) throw new DataError(field, "must be a full https:// address");
  return url;
}

// A number that can receive calls or WhatsApp: a mobile of a known country, or any +number outside those countries.
function phoneNumber(value, field, country, { landline = false } = {}) {
  if (typeof value === "number") throw new DataError(field, 'write it in quotes, for example "+962 79 000 0000"');
  // A number copied from a phone often comes wrapped in direction marks. Only digits reach the page, so drop them.
  const input = text(typeof value === "string" ? value.replace(DIRECTION_MARKS, "") : value, field, { max: 30 });
  const mobile = parseMobile(input, { country });
  if (mobile) return { e164: mobile.e164, display: formatInternational(mobile) };
  const clean = cleanNumber(input).replace(/^00/, "+");
  const known = DIAL_CODES.some((code) => clean.startsWith(`+${code}`));
  if (/^\+[1-9]\d{7,14}$/.test(clean) && (landline || !known)) return { e164: clean, display: clean };
  throw new DataError(field, landline
    ? "not a number. Write it with + and the country code, or set contact.country and write a mobile number"
    : "not a valid mobile number. Write it with the country code, for example +962 79 000 0000");
}

// The largest price in the smallest unit (10 million JOD). With 99 of each of 3000 items,
// the order total is still an exact integer.
export const MAX_PRICE = 1e10;

function price(value, field, currency) {
  const { decimals } = CURRENCIES[currency];
  const s = typeof value === "number" ? String(value) : typeof value === "string" ? toLatinDigits(value).replace("\u066b", ".").trim() : "";
  const m = /^(\d{1,9})(?:\.(\d+))?$/.exec(s);
  if (!m || (m[2] ?? "").length > decimals) {
    throw new DataError(field, `must be a price such as 2.5, with at most ${decimals} decimals for ${currency}`);
  }
  const minor = Number(m[1] + (m[2] ?? "").padEnd(decimals, "0"));
  if (minor > MAX_PRICE) throw new DataError(field, `is larger than ${MAX_PRICE / 10 ** decimals} ${currency}`);
  return minor;
}

function hours(value, languages) {
  return list(value, "hours", { max: 14 }).map((row, i) => {
    const at = `hours[${i}]`;
    object(row, at, ["days", "from", "to", "closed"]);
    const days = localized(row.days, `${at}.days`, languages, { max: 60 });
    if (row.closed !== undefined) {
      if (row.closed !== true || row.from !== undefined || row.to !== undefined) {
        throw new DataError(at, 'give either "closed": true or both "from" and "to"');
      }
      return { days, closed: true };
    }
    const time = (key) => {
      if (typeof row[key] !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(row[key])) {
        throw new DataError(`${at}.${key}`, "must be a time such as 09:00");
      }
      return row[key];
    };
    return { days, from: time("from"), to: time("to") };
  });
}

function contact(value, languages) {
  object(value, "contact", ["country", "phone", "whatsapp", "email", "address", "mapUrl", "links"]);
  let country = null;
  if (value.country !== undefined) {
    country = typeof value.country === "string" ? value.country.toUpperCase() : null;
    if (!MOBILE_COUNTRIES.includes(country)) throw new DataError("contact.country", `must be one of ${MOBILE_COUNTRIES.join(", ")}`);
  }
  const email = optional(value.email, (v) => {
    const ok = safeEmail(v);
    if (!ok) throw new DataError("contact.email", "must be a plain email address");
    return ok;
  });
  return {
    phone: optional(value.phone, (v) => phoneNumber(v, "contact.phone", country, { landline: true })),
    whatsapp: optional(value.whatsapp, (v) => phoneNumber(v, "contact.whatsapp", country)),
    email,
    address: optional(value.address, (v) => localized(v, "contact.address", languages)),
    mapUrl: optional(value.mapUrl, (v) => link(v, "contact.mapUrl")),
    links: list(value.links ?? [], "contact.links", { max: 10 }).map((row, i) => {
      const at = `contact.links[${i}]`;
      object(row, at, ["label", "url"]);
      return { label: localized(row.label, `${at}.label`, languages, { max: 40 }), url: link(row.url, `${at}.url`) };
    }),
  };
}

// highlights and services: a title, an explanation and, for services, an optional price.
function cards(value, field, languages, currency, { min = 0, priced = false } = {}) {
  return list(value, field, { min, max: 30 }).map((row, i) => {
    const at = `${field}[${i}]`;
    object(row, at, priced ? ["title", "text", "price"] : ["title", "text"]);
    if (row.price !== undefined && !currency) throw new DataError(`${at}.price`, 'add "currency" to the data file to use prices');
    return {
      title: localized(row.title, `${at}.title`, languages, { max: 80 }),
      text: localized(row.text, `${at}.text`, languages, { max: 400 }),
      price: priced ? optional(row.price, (v) => price(v, `${at}.price`, currency)) : null,
    };
  });
}

function sections(value, languages, currency) {
  return list(value, "sections", { min: 1, max: 30 }).map((section, i) => {
    const at = `sections[${i}]`;
    object(section, at, ["title", "items"]);
    return {
      title: localized(section.title, `${at}.title`, languages, { max: 60 }),
      items: list(section.items, `${at}.items`, { min: 1, max: 100 }).map((item, j) => {
        const where = `${at}.items[${j}]`;
        object(item, where, ["name", "description", "price"]);
        return {
          name: localized(item.name, `${where}.name`, languages, { max: 80 }),
          description: optional(item.description, (v) => localized(v, `${where}.description`, languages, { max: 240 })),
          price: price(item.price, `${where}.price`, currency),
        };
      }),
    };
  });
}

export function validate(data) {
  if (!isObject(data)) throw new DataError("data", "must be an object { }");
  const template = data.template;
  if (!TEMPLATES.includes(template)) throw new DataError("template", `must be one of ${TEMPLATES.join(", ")}`);
  object(data, "data", [...COMMON, ...EXTRA[template]]);

  const languages = list(data.languages ?? ["ar", "en"], "languages", { min: 1, max: 2 });
  if (!languages.every((l) => LANGUAGES.includes(l)) || new Set(languages).size !== languages.length) {
    throw new DataError("languages", 'must be ["ar"], ["en"], ["ar","en"] or ["en","ar"]');
  }
  if (data.demo !== undefined && typeof data.demo !== "boolean") throw new DataError("demo", "must be true or false");

  object(data.theme ?? {}, "theme", ["color"]);
  const color = data.theme?.color ?? "#1f6f5c";
  if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) throw new DataError("theme.color", "must be a colour such as #1f6f5c");

  object(data.business, "business", ["name", "tagline", "about"]);
  const about = data.business.about;
  if (template === "site" && about === undefined) throw new DataError("business.about", "is required for the site template");

  let currency = null;
  if (data.currency !== undefined || template === "menu" || template === "catalogue") {
    currency = data.currency;
    if (typeof currency !== "string" || !Object.hasOwn(CURRENCIES, currency)) {
      throw new DataError("currency", `must be one of ${Object.keys(CURRENCIES).join(", ")}`);
    }
  }

  const out = {
    template,
    languages: [...languages],
    demo: data.demo === true,
    theme: { color: color.toLowerCase() },
    business: {
      name: localized(data.business.name, "business.name", languages, { max: 60 }),
      tagline: localized(data.business.tagline, "business.tagline", languages, { max: 140 }),
      about: optional(about, (v) => localized(v, "business.about", languages, { max: 2000, multiline: true })),
    },
    contact: contact(data.contact ?? {}, languages),
    hours: hours(data.hours ?? [], languages),
    currency,
  };
  if (template === "landing" || template === "site") out.highlights = cards(data.highlights ?? [], "highlights", languages, currency);
  if (template === "site") out.services = cards(data.services, "services", languages, currency, { min: 1, priced: true });
  if (template === "menu" || template === "catalogue") out.sections = sections(data.sections, languages, currency);
  if (template === "menu") {
    out.url = link(data.url, "url");
    const bytes = new TextEncoder().encode(out.url).length;
    if (bytes > qrCapacity("M")) throw new DataError("url", `is too long for the QR code (${bytes} bytes, limit ${qrCapacity("M")})`);
  }
  if (template === "catalogue" && !out.contact.whatsapp) throw new DataError("contact.whatsapp", "is required: orders are sent to it");
  return out;
}
