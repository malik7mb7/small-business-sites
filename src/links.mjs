// Link and address checks. Anything not accepted here never reaches a page.

/** An https URL without a user name or password, normalised. Returns null when not acceptable. */
export function safeUrl(input) {
  if (typeof input !== "string" || input.length > 2000 || /[\u0000- \u007f-\u009f\\]/.test(input)) return null;
  if (!/^https:\/\//i.test(input)) return null;
  let url;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) return null;
  return url.href;
}

const UNSAFE_TO_SHOW = /[\s\p{C}\p{Z}\p{Default_Ignorable_Code_Point}/?#&=%]/u;

/**
 * The address as people read it: percent codes become letters. A run that would decode into a hidden
 * character, a space or a character with a meaning in addresses stays encoded.
 */
export function readableUrl(href) {
  return href.replace(/(?:%[0-9a-f]{2})+/gi, (run) => {
    try {
      const decoded = decodeURIComponent(run);
      return UNSAFE_TO_SHOW.test(decoded) ? run : decoded;
    } catch {
      return run;
    }
  });
}

/** A plain email address. No display name, no query such as ?bcc=. */
export function safeEmail(input) {
  if (typeof input !== "string" || input.length > 254) return null;
  return /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(input) ? input : null;
}
