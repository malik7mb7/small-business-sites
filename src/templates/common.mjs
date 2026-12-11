// The page shell and the blocks that more than one template uses.

import { createHash } from "node:crypto";
import { html, raw } from "../html.mjs";
import { STRINGS } from "../strings.mjs";
import { stylesheet } from "../styles.mjs";
import { CURRENCIES } from "../validate.mjs";
import { formatMoney } from "../order.mjs";

export function context(data, lang) {
  const currency = data.currency && CURRENCIES[data.currency];
  return {
    data,
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    t: STRINGS[lang],
    L: (field) => field[lang],
    currency: currency
      ? { decimals: currency.decimals, symbol: lang === "ar" ? currency.ar : data.currency, symbolFirst: lang !== "ar" }
      : null,
  };
}

export const money = (ctx, minor) => html`<bdi class="price">${formatMoney(minor, ctx.currency)}</bdi>`;

/** The folder of a language inside the output: the first language is at the root. */
export const folder = (data, lang) => (lang === data.languages[0] ? "" : `${lang}/`);

const hash = (text) => `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;

/** A complete self-contained page. The Content-Security-Policy allows only the style and script written here. */
export function document({ lang, dir, title, description, color, body, script = "" }) {
  const css = stylesheet(color);
  const csp = [
    "default-src 'none'",
    `style-src ${hash(css)}`,
    script && `script-src ${hash(script)}`,
    "img-src data:",
    "base-uri 'none'",
    "form-action 'none'",
  ].filter(Boolean).join("; ");
  const icon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${color}'><path d='M5 5h14v14H5z'/><path d='M12 2l10 10-10 10L2 12z'/></svg>`)}`;
  const head = html`<title>${title}</title>
<meta name="description" content="${description}">`;
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
${head}
<link rel="icon" href="${icon}">
<style>${css}</style>
</head>
<body>
${body}
${script ? `<script>${script}</script>\n` : ""}</body>
</html>
`;
}

/**
 * A normal business page: sign, optional navigation, content and footer.
 * file: this page's file name. heading: page title for inner pages (the sign then holds the name as a link).
 */
export function page(ctx, { file, heading = null, nav = null, main, after = null, script = "" }) {
  const { data, lang, t, L, dir } = ctx;
  const name = L(data.business.name);
  const other = data.languages.find((l) => l !== lang);
  const otherHref = other && `${lang === data.languages[0] ? "" : "../"}${folder(data, other)}${file}`;
  const body = html`<a class="skip" href="#main">${t.skip}</a>
<header class="sign">
<div class="top">${other && html`<a href="${otherHref}" lang="${other}" dir="${other === "ar" ? "rtl" : "ltr"}" hreflang="${other}">${t.other}</a>`}</div>
<div class="board">
${heading ? html`<p class="name"><a href="index.html">${name}</a></p>` : html`<h1 class="name">${name}</h1>`}
<p>${L(data.business.tagline)}</p>
</div>
</header>
<div class="awning" aria-hidden="true"></div>
${nav}
<main id="main">
${heading && html`<h1 class="title">${heading}</h1>`}
${main}
</main>
${after}
<footer>
${data.demo && html`<p class="demo">${t.demo}</p>`}
<p>${name}${data.contact.address && html` · ${L(data.contact.address)}`}</p>
</footer>`;
  return document({
    lang,
    dir,
    title: heading ? `${heading} | ${name}` : name,
    description: L(data.business.tagline),
    color: data.theme.color,
    body,
    script,
  });
}

// Demo builds never link to a number or an address, even an invented one.
export const whatsappHref = (ctx) =>
  ctx.data.demo ? `https://wa.me/?text=${encodeURIComponent(ctx.t.demo)}` : `https://wa.me/${ctx.data.contact.whatsapp.e164.slice(1)}`;

export function actions(ctx) {
  const { data, t } = ctx;
  const { phone, whatsapp, mapUrl } = data.contact;
  const items = [
    whatsapp && html`<a class="btn solid" href="${whatsappHref(ctx)}" rel="noopener noreferrer">${t.whatsapp}</a>`,
    phone && !data.demo && html`<a class="btn" href="tel:${phone.e164}">${t.call}</a>`,
    mapUrl && html`<a class="btn" href="${mapUrl}" rel="noopener noreferrer">${t.map}</a>`,
  ].filter(Boolean);
  return items.length > 0 && html`<ul class="actions">${items.map((a) => html`<li>${a}</li>`)}</ul>`;
}

export const section = (id, title, content) => html`<section aria-labelledby="${id}">
<h2 class="title" id="${id}">${title}</h2>
${content}
</section>`;

export function contactSection(ctx) {
  const { data, t, L } = ctx;
  const { phone, whatsapp, email, address, mapUrl, links } = data.contact;
  const linked = (href, label) =>
    data.demo ? html`<bdi dir="ltr">${label}</bdi>` : html`<a href="${href}" rel="noopener noreferrer" dir="ltr">${label}</a>`;
  const external = (url) => html`<a href="${url}" rel="noopener noreferrer" dir="ltr">${new URL(url).hostname}</a>`;
  const rows = [
    phone && [t.phone, linked(`tel:${phone.e164}`, phone.display)],
    whatsapp && [t.whatsappName, linked(`https://wa.me/${whatsapp.e164.slice(1)}`, whatsapp.display)],
    email && [t.email, linked(`mailto:${email}`, email)],
    address && [t.address, L(address)],
    mapUrl && [t.map, external(mapUrl)],
    ...links.map((l) => [L(l.label), external(l.url)]),
  ].filter(Boolean);
  return rows.length > 0 && section("contact", t.contact, html`<dl>${rows.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`);
}

export function hoursSection(ctx) {
  const { data, t, L } = ctx;
  const rows = data.hours.map((h) => html`<tr><th scope="row">${L(h.days)}</th><td>${h.closed ? t.closed : html`<bdi dir="ltr">${h.from} – ${h.to}</bdi>`}</td></tr>`);
  return data.hours.length > 0 && section("hours", t.hours, html`<table><tbody>${rows}</tbody></table>`);
}

// level: the heading level of a card, one below the heading above the list.
export function cardList(ctx, items, level = 3) {
  const { L } = ctx;
  const heading = (title) => (level === 2 ? html`<h2>${title}</h2>` : html`<h3>${title}</h3>`);
  return html`<ul class="cards">${items.map((c) => html`<li>${heading(L(c.title))}<p>${L(c.text)}</p>${c.price !== null && html`<p>${money(ctx, c.price)}</p>`}</li>`)}</ul>`;
}

/** Links to the sections of a menu or catalogue. */
export function sectionLinks(ctx) {
  const { data, t, L } = ctx;
  return html`<nav class="chips" aria-label="${t.sections}"><ul>${data.sections.map((s, i) => html`<li><a href="#s${i + 1}">${L(s.title)}</a></li>`)}</ul></nav>`;
}

// A line with only spaces on it also ends a paragraph: editors often leave them.
export const paragraphs = (text) => text.split(/\n\s*\n/).map((p) => html`<p>${p.trim()}</p>`);

/** The optional "about" text at the top of a menu or catalogue. */
export const intro = ({ data, L }) => data.business.about && html`<div class="lead">${paragraphs(L(data.business.about))}</div>`;

export { raw };
