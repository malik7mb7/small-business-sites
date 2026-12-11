// Build every file in examples/ into dist/<name>/.
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { main } from "../bin/build.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// Paths as the reader typed them: relative to the current folder, with "/" on every system.
const shown = (path) => relative(process.cwd(), path).split("\\").join("/") || ".";
for (const file of readdirSync(join(root, "examples")).filter((f) => f.endsWith(".json")).sort()) {
  const code = main([shown(join(root, "examples", file)), "--out", shown(join(root, "dist", file.slice(0, -5)))]);
  if (code !== 0) process.exitCode = code;
}
