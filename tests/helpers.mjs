import { readFileSync } from "node:fs";

export const example = (name) => JSON.parse(readFileSync(new URL(`../examples/${name}.json`, import.meta.url), "utf8"));
export const NAMES = ["landing", "menu", "catalogue", "site"];
