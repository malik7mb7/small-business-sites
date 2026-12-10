import { readFileSync } from "node:fs";
import { html } from "../html.mjs";
import { page, money, actions, contactSection, hoursSection, section, sectionLinks, intro, whatsappHref } from "./common.mjs";

// The page runs the same order code that the tests check: the module without its "export" words, then the page code.
const source = (name) => readFileSync(new URL(name, import.meta.url), "utf8").replace(/\r\n/g, "\n");
export const clientScript = () =>
  `(()=>{"use strict";\n${source("../order.mjs").replace(/^export /gm, "")}\n${source("./catalogue-client.js")}})();`;

export function catalogue(ctx) {
  const { data, t, L, currency } = ctx;
  const number = data.demo ? "" : data.contact.whatsapp.e164.slice(1);
  const good = (item) => html`<li class="good" data-name="${L(item.name)}" data-price="${item.price}">
<div><h3>${L(item.name)}</h3>${item.description && html`<p class="desc">${L(item.description)}</p>`}</div>
${money(ctx, item.price)}
<div class="qty" role="group" aria-label="${t.quantity}: ${L(item.name)}">
<button type="button" data-step="-1" aria-label="${t.decrease}: ${L(item.name)}">−</button>
<input type="text" value="0" inputmode="numeric" autocomplete="off" aria-label="${t.quantity}: ${L(item.name)}">
<button type="button" data-step="1" aria-label="${t.increase}: ${L(item.name)}">+</button>
</div>
</li>`;
  const main = html`${intro(ctx)}
${sectionLinks(ctx)}
<noscript><p class="demo">${t.noScript} <a href="${whatsappHref(ctx)}" rel="noopener noreferrer">${t.whatsapp}</a></p></noscript>
${data.sections.map((s, i) => section(`s${i + 1}`, L(s.title), html`<ul class="list">${s.items.map(good)}</ul>`))}
<section class="order" id="order" aria-labelledby="order-title" data-number="${number}" data-decimals="${currency.decimals}" data-symbol="${currency.symbol}" data-symbol-first="${currency.symbolFirst ? "1" : ""}" data-greeting="${t.greeting}" data-total="${t.total}" data-customer="${t.customer}" data-note="${t.note}">
<h2 class="title" id="order-title">${t.yourOrder}</h2>
<p id="empty">${t.empty}</p>
<pre class="preview" id="preview" dir="auto" hidden></pre>
<label for="customer">${t.customer} (${t.optional})</label>
<input id="customer" maxlength="60" autocomplete="name">
<label for="note">${t.note} (${t.optional})</label>
<textarea id="note" maxlength="300" rows="3"></textarea>
<a class="btn solid" id="send" role="link" aria-disabled="true" rel="noopener noreferrer">${t.send}</a>
<p class="desc">${t.sendHint}</p>
</section>
${actions(ctx)}
${hoursSection(ctx)}
${contactSection(ctx)}`;
  const after = html`<aside class="bar" aria-label="${t.yourOrder}">
<span role="status">${t.itemCount}: <bdi id="count">0</bdi> · ${t.total}: <bdi id="sum"></bdi></span>
<a href="#order">${t.review}</a>
</aside>`;
  return { "index.html": page(ctx, { file: "index.html", main, after, script: clientScript() }) };
}
