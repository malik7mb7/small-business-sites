import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast, themeColors, PAPER } from "../src/theme.mjs";

test("known contrast values", () => {
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21);
  assert.equal(contrast("#777777", "#777777"), 1);
});

test("any colour gives readable text, in light and dark", () => {
  const steps = ["00", "33", "77", "aa", "ee", "ff"];
  for (const r of steps) for (const g of steps) for (const b of steps) {
    const color = `#${r}${g}${b}`;
    const t = themeColors(color);
    assert.ok(contrast(t.onBand, t.band) >= 4.5, `${color} on band`);
    for (const surface of [PAPER.light.paper, PAPER.light.card]) assert.ok(contrast(t.accentLight, surface) >= 4.5, `${color} light`);
    for (const surface of [PAPER.dark.paper, PAPER.dark.card]) assert.ok(contrast(t.accentDark, surface) >= 4.5, `${color} dark`);
  }
});

test("the fixed colours are readable too", () => {
  for (const set of Object.values(PAPER)) {
    for (const surface of [set.paper, set.card]) {
      assert.ok(contrast(set.ink, surface) >= 4.5);
      assert.ok(contrast(set.soft, surface) >= 4.5);
      assert.ok(contrast(set.rule, surface) >= 3, "control borders");
    }
  }
});
