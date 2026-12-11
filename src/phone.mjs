// Mobile numbers for the pages, on top of arabic-kit v0.1.2 (src/vendor/arabic-kit/, copied
// unchanged). This file only adapts the names that validate.mjs uses.
// Patterns describe mobile ranges in use in 2026; operators add new ranges from time to time.

import { parseMobile, formatMobile, MOBILE_COUNTRIES } from "./vendor/arabic-kit/phone.js";
import { toLatinDigits, SPACE_CHARS, BIDI_MARKS } from "./vendor/arabic-kit/text.js";

export { parseMobile, MOBILE_COUNTRIES, toLatinDigits };

/** Country calling codes of MOBILE_COUNTRIES. arabic-kit keeps them inside phone.js; a test checks they agree. */
export const DIAL_CODES_BY_COUNTRY = Object.freeze({
  JO: "962", PS: "970", SY: "963", LB: "961", SA: "966", AE: "971", KW: "965", QA: "974", BH: "973", OM: "968",
});
export const DIAL_CODES = Object.freeze(MOBILE_COUNTRIES.map((c) => DIAL_CODES_BY_COUNTRY[c]));

/** Direction marks that phones and chat apps put around a copied number (arabic-kit's BIDI_MARKS). */
export const DIRECTION_MARKS = new RegExp(`[${BIDI_MARKS}]`, "g");

const SEPARATORS = new RegExp(`[${SPACE_CHARS}${BIDI_MARKS}\\-().]`, "g");

/** Latin digits, without spaces, direction marks and the usual separators. */
export function cleanNumber(input) {
  return toLatinDigits(String(input)).replace(SEPARATORS, "");
}

/** "+962 79 123 4567" for a result of parseMobile. */
export function formatInternational(parsed) {
  return formatMobile(parsed.e164);
}
