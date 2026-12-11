// Mobile numbers for Jordan, the Levant and the Gulf.
// Patterns describe mobile ranges in use in 2026; operators add new ranges from time to time.

import { toLatinDigits, SPACE_CHARS, BIDI_MARKS } from "./text.js";

// Spaces, direction marks and the usual separators: 079-123 4567, (079) 1234567, 079.123.4567.
const SEPARATORS = new RegExp(`[${SPACE_CHARS}${BIDI_MARKS}\\-().]`, "g");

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

function countryOption(country) {
  if (country === undefined || country === null) return null;
  const c = String(country).toUpperCase();
  if (!COUNTRIES[c]) throw new RangeError(`Unknown country: ${country}. Known: ${MOBILE_COUNTRIES.join(", ")}`);
  return c;
}

function clean(input) {
  return toLatinDigits(String(input)).replace(SEPARATORS, "");
}

/**
 * Read a mobile number written in any common form: 0791234567, +962791234567, 00962 79 123 4567, ٠٧٩١٢٣٤٥٦٧.
 * country: used only for numbers written without a country code.
 * Returns { country, nationalNumber, e164 } or null when it is not a valid mobile number.
 */
export function parseMobile(input, options = {}) {
  const fallback = countryOption(options.country);
  let s = clean(input);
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
    if (!fallback) return null;
    country = fallback;
    // Exports from WhatsApp and CRMs often drop the + but keep the country code: 962791234567.
    const code = COUNTRIES[country].code;
    if (nsn.startsWith(code) && !COUNTRIES[country].mobile.test(nsn.replace(/^0/, ""))) nsn = nsn.slice(code.length);
    if (COUNTRIES[country].trunk && nsn.startsWith("0")) nsn = nsn.slice(1);
  }
  if (!COUNTRIES[country].mobile.test(nsn)) return null;
  return { country, nationalNumber: nsn, e164: `+${COUNTRIES[country].code}${nsn}` };
}

/** True when input is a valid mobile number (of country, when given). */
export function isValidMobile(input, country) {
  const c = countryOption(country);
  const p = parseMobile(input, { country: c });
  return p !== null && (c === null || p.country === c);
}

// Digit groups for display: 9 digits -> 2-3-4 (or 3-3-3 in Syria), 8 digits -> 4-4 (Gulf) or 2-3-3 (Lebanon), 7 -> 1-3-3.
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

/**
 * Format a mobile number. style: "international" (default, +962 79 123 4567), "national" (079 123 4567) or "e164" (+962791234567).
 * Returns null when the input is not a valid mobile number.
 */
export function formatMobile(input, options = {}) {
  const style = options.style ?? "international";
  if (!["international", "national", "e164"].includes(style)) {
    throw new TypeError('style must be "international", "national" or "e164"');
  }
  const p = parseMobile(input, options);
  if (!p) return null;
  const g = groups(p.country, p.nationalNumber);
  if (style === "e164") return p.e164;
  if (style === "international") return `+${COUNTRIES[p.country].code} ${g.join(" ")}`;
  // National style. Lebanon's 8-digit mobile numbers are dialled without the 0.
  if (COUNTRIES[p.country].trunk && !(p.country === "LB" && p.nationalNumber.length === 8)) g[0] = "0" + g[0];
  return g.join(" ");
}
