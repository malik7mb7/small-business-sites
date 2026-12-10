// Turn a data object into the files of a website. Nothing is written to disk here.

import { validate } from "./validate.mjs";
import { qrSvg } from "./qr.mjs";
import { context, folder } from "./templates/common.mjs";
import { landing } from "./templates/landing.mjs";
import { menu, tableCard } from "./templates/menu.mjs";
import { catalogue } from "./templates/catalogue.mjs";
import { site } from "./templates/site.mjs";

const RENDER = { landing, menu, catalogue, site };

/** Returns a Map of relative path -> file content. Throws DataError when the data is not acceptable. */
export function buildSite(input) {
  const data = validate(input);
  const files = new Map();
  for (const lang of data.languages) {
    for (const [name, content] of Object.entries(RENDER[data.template](context(data, lang)))) {
      files.set(folder(data, lang) + name, content);
    }
  }
  if (data.template === "menu") {
    files.set("table-card.html", tableCard(context(data, data.languages[0])));
    files.set("qr.svg", qrSvg(data.url, { label: data.business.name[data.languages[0]] }) + "\n");
  }
  return files;
}
