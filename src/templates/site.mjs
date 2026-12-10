import { html, raw } from "../html.mjs";
import { page, actions, contactSection, hoursSection, cardList, section, paragraphs } from "./common.mjs";

export function site(ctx) {
  const { data, t, L } = ctx;
  const pages = [
    ["index.html", t.home],
    ["services.html", t.services],
    ["about.html", t.about],
    ["contact.html", t.contact],
  ];
  const build = (file, heading, main) => {
    const links = pages.map(([href, label]) => html`<li><a href="${href}"${href === file && raw(' aria-current="page"')}>${label}</a></li>`);
    const nav = html`<nav class="pages" aria-label="${t.pages}"><ul>${links}</ul></nav>`;
    return page(ctx, { file, heading, nav, main });
  };
  const about = paragraphs(L(data.business.about));
  return {
    "index.html": build("index.html", null, html`<div class="lead">${about[0]}</div>
${actions(ctx)}
${section("services", t.services, html`${cardList(ctx, data.services.slice(0, 3))}<p><a href="services.html">${t.allServices}</a></p>`)}
${hoursSection(ctx)}`),
    "services.html": build("services.html", t.services, html`${cardList(ctx, data.services, 2)}
${actions(ctx)}`),
    "about.html": build("about.html", t.about, html`${about}
${data.highlights.length > 0 && section("highlights", t.highlights, cardList(ctx, data.highlights))}`),
    "contact.html": build("contact.html", t.contact, html`${actions(ctx)}
${contactSection(ctx)}
${hoursSection(ctx)}`),
  };
}
