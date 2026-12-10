import { html } from "../html.mjs";
import { page, actions, contactSection, hoursSection, cardList, section, paragraphs } from "./common.mjs";

export function landing(ctx) {
  const { data, t, L } = ctx;
  const main = html`${actions(ctx)}
${data.business.about && section("about", t.about, paragraphs(L(data.business.about)))}
${data.highlights.length > 0 && section("highlights", t.highlights, cardList(ctx, data.highlights))}
${hoursSection(ctx)}
${contactSection(ctx)}`;
  return { "index.html": page(ctx, { file: "index.html", main }) };
}
