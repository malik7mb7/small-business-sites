import { html, raw } from "../html.mjs";
import { qrSvg } from "../qr.mjs";
import { readableUrl } from "../links.mjs";
import { STRINGS } from "../strings.mjs";
import { page, document, money, actions, contactSection, hoursSection, section, sectionLinks, intro, folder } from "./common.mjs";

const qr = (ctx) => raw(qrSvg(ctx.data.url, { label: ctx.t.qrAlt }));

// Each part is isolated, so right-to-left words keep their place in the left-to-right address.
const shownUrl = (url) =>
  html`<p class="url">${readableUrl(url).split(/([/?#&=.:]+)/).map((part, i) => (i % 2 ? part : part && html`<bdi>${part}</bdi>`))}</p>`;

export function menu(ctx) {
  const { data, lang, t, L } = ctx;
  const root = folder(data, lang) ? "../" : "";
  const main = html`${intro(ctx)}
${sectionLinks(ctx)}
${data.sections.map((s, i) => section(`s${i + 1}`, L(s.title), html`<ul class="list">${s.items.map((item) => html`<li class="dish">
<div class="line"><h3>${L(item.name)}</h3><span class="leader" aria-hidden="true"></span>${money(ctx, item.price)}</div>
${item.description && html`<p class="desc">${L(item.description)}</p>`}
</li>`)}</ul>`))}
<section class="qr" aria-labelledby="qr">
<h2 class="title" id="qr">${t.qrTitle}</h2>
${qr(ctx)}
${shownUrl(data.url)}
<p class="noprint"><a href="${root}table-card.html">${t.tableCard}</a></p>
</section>
${actions(ctx)}
${hoursSection(ctx)}
${contactSection(ctx)}`;
  return { "index.html": page(ctx, { file: "index.html", main }) };
}

/** One printable card for the tables, with every language of the menu. */
export function tableCard(ctx) {
  const { data, lang, dir, L, t } = ctx;
  const body = html`<main class="card-page">
<h1>${L(data.business.name)}</h1>
${data.languages.map((l) => html`<p lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">${STRINGS[l].scan}</p>`)}
${qr(ctx)}
${shownUrl(data.url)}
${data.demo && html`<p>${data.languages.map((l) => html`<span lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">${STRINGS[l].demo}</span><br>`)}</p>`}
<p class="noprint"><a href="index.html">${t.back}</a></p>
</main>`;
  return document({ lang, dir, title: `${t.tableCard} | ${L(data.business.name)}`, description: t.scan, color: data.theme.color, body });
}
