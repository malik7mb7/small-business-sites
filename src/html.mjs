// HTML building with escaping on by default.

/** Markup that is already safe to put in a page. */
export class Raw {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

export const raw = (text) => new Raw(String(text));

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function render(value) {
  if (value === null || value === undefined || value === false) return "";
  if (value instanceof Raw) return value.text;
  if (Array.isArray(value)) return value.map(render).join("");
  return escapeHtml(value);
}

/** Tagged template: every ${value} is escaped unless it is Raw (or an array of Raw). Always quote attributes. */
export function html(strings, ...values) {
  return new Raw(strings.reduce((out, s, i) => out + render(values[i - 1]) + s));
}
