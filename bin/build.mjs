#!/usr/bin/env node
// Build one website from one data file: node bin/build.mjs <data.json> --out <folder>

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSite } from "../src/build.mjs";

// Written into every output folder, so a later build knows the folder is its own.
export const MARKER = ".small-business-sites";
const HELP = `Usage: node bin/build.mjs <data.json> --out <folder>

Reads one data file and writes the website into <folder>.
The folder must be empty, new, or one that this tool wrote before.`;

export function main(argv = process.argv.slice(2), out = console) {
  if (argv.includes("--help") || argv.includes("-h")) {
    out.log(HELP);
    return 0;
  }
  const at = argv.indexOf("--out");
  const dir = at === -1 ? undefined : argv[at + 1];
  const rest = argv.filter((_, i) => at === -1 || (i !== at && i !== at + 1));
  if (!dir || dir.startsWith("-") || rest.length !== 1 || rest[0].startsWith("-")) {
    out.error(HELP);
    return 2;
  }
  let data;
  try {
    data = JSON.parse(readFileSync(rest[0], "utf8").replace(/^\ufeff/, ""));
  } catch (err) {
    out.error(`Cannot read ${rest[0]}: ${err.message}`);
    return 1;
  }
  let files;
  try {
    files = buildSite(data);
  } catch (err) {
    if (err.name !== "DataError") throw err;
    out.error(`Problem in ${rest[0]}\n  ${err.message}`);
    return 1;
  }
  const target = resolve(dir);
  try {
    if (existsSync(target) && readdirSync(target).length > 0 && !existsSync(join(target, MARKER))) {
      out.error(`${dir} is not empty and was not written by this tool. Choose an empty or new folder.`);
      return 1;
    }
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, MARKER), "Folder written by small-business-sites. Files here are replaced on the next build.\n");
    for (const [name, content] of files) {
      const path = join(target, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
  } catch (err) {
    out.error(`Cannot write ${dir}: ${err.message}`);
    return 1;
  }
  for (const name of files.keys()) out.log(`write  ${name}`);
  out.log(`\n${files.size} file(s) in ${dir}`);
  return 0;
}

function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) process.exitCode = main();
