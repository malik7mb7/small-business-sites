// Mobile number parsing and formatting.
// Copied from arabic-kit (js/phone.js, with toLatinDigits from js/text.js), version 0.1.0, MIT,
// Copyright (c) 2026 malik7mb7. Changes: both files merged, helpers not used here removed,
// isolate marks (U+2066-U+2069) and the Arabic letter mark (U+061C) also removed from numbers.
// Patterns describe mobile ranges in use in 2026; operators add new ranges from time to time.

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

/** Arabic-Indic and Persian digits to 0-9. Other characters stay as they are. */
export function toLatinDigits(text) {
  return String(text).replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : PERSIAN.indexOf(d));
  });
}

const COUNTRIES = Object.freeze({
  JO: { code: "962", trunk: true, mobile: /^7[789]\d{7}$/ },
  PS: { code: "970", trunk: true, mobile: /^5[69]\d{7}$/ },
  SY: { code: "963", trunk: true, mobile: /^9[3-9]\d{7}$/ },
  LB: { code: "961", trunk: true, mobile: /^(?:3\d{6}|(?:7[01689]|81)\d{6})$/ },
  SA: { code: "966", trunk: true, mobile: /^5\d{8}$/ },
  AE: { code: "971", trunk: true, mobile: /^5[024568]\d{7}$/ },
  KW: { code: "965", trunk: false, mobile: /^(?:41|[569]\d)\d{6}$/ },
  QA: { code: "974", trunk: false, mobile: /^[3567]\d{7}$/ },
  BH: { code: "973", trunk: false, mobile: /^(?:3\d|66)\d{6}$/ },
  OM: { code: "968", trunk: false, mobile: /^[79]\d{7}$/ },
});

export const MOBILE_COUNTRIES = Object.freeze(Object.keys(COUNTRIES));
export const DIAL_CODES = Object.freeze(Object.values(COUNTRIES).map((c) => c.code));

/** Direction marks that phones and chat apps put around a copied number. */
export const DIRECTION_MARKS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

export function cleanNumber(input) {
  return toLatinDigits(String(input)).replace(DIRECTION_MARKS, "").replace(/[\s\-().]/g, "");
}

/**
 * Read a mobile number written in any common form: 0791234567, +962791234567, 00962 79 123 4567.
 * country: used only for numbers written without a country code.
 * Returns { country, nationalNumber, e164 } or null when it is not a valid mobile number.
 */
export function parseMobile(input, options = {}) {
  const fallback = options.country ?? null;
  let s = cleanNumber(input);
  let international = false;
  if (s.startsWith("+")) { s = s.slice(1); international = true; }
  else if (s.startsWith("00")) { s = s.slice(2); international = true; }
  if (!/^\d+$/.test(s)) return null;

  let country = null;
  let nsn = s;
  if (international) {
    country = MOBILE_COUNTRIES.find((c) => s.startsWith(COUNTRIES[c].code)) ?? null;
    if (!country) return null;
    nsn = s.slice(3);
    if (COUNTRIES[country].trunk && nsn.startsWith("0")) nsn = nsn.slice(1);
  } else {
    if (!fallback || !COUNTRIES[fallback]) return null;
    country = fallback;
    // Exports from WhatsApp and CRMs often drop the + but keep the country code: 962791234567.
    const code = COUNTRIES[country].code;
    if (nsn.startsWith(code) && !COUNTRIES[country].mobile.test(nsn.replace(/^0/, ""))) nsn = nsn.slice(code.length);
    if (COUNTRIES[country].trunk && nsn.startsWith("0")) nsn = nsn.slice(1);
  }
  if (!COUNTRIES[country].mobile.test(nsn)) return null;
  return { country, nationalNumber: nsn, e164: `+${COUNTRIES[country].code}${nsn}` };
}

// Digit groups for display.
function groups(country, nsn) {
  let sizes;
  if (nsn.length === 9) sizes = country === "SY" ? [3, 3, 3] : [2, 3, 4];
  else if (nsn.length === 8) sizes = country === "LB" ? [2, 3, 3] : [4, 4];
  else sizes = [1, 3, 3];
  const out = [];
  let i = 0;
  for (const n of sizes) { out.push(nsn.slice(i, i + n)); i += n; }
  return out;
}

/** "+962 79 123 4567" for a result of parseMobile. */
export function formatInternational(parsed) {
  return `+${COUNTRIES[parsed.country].code} ${groups(parsed.country, parsed.nationalNumber).join(" ")}`;
}
