// Build every file in examples/ into dist/<name>/.
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { main } from "../bin/build.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
for (const file of readdirSync(join(root, "examples")).filter((f) => f.endsWith(".json"))) {
  const code = main([join(root, "examples", file), "--out", join(root, "dist", file.slice(0, -5))]);
  if (code !== 0) process.exitCode = code;
}
