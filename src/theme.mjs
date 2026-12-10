// One theme colour in, readable colours out (WCAG contrast of at least 4.5 to 1 for text).

export const PAPER = Object.freeze({
  light: Object.freeze({ paper: "#fbf6ec", card: "#fffdf8", ink: "#201a14", soft: "#5c5146", rule: "#8f8272" }),
  dark: Object.freeze({ paper: "#171310", card: "#221c17", ink: "#f3eadb", soft: "#c4b6a2", rule: "#8d806f" }),
});

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (values) => `#${values.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

function luminance(color) {
  const [r, g, b] = rgb(color).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Mix the colour towards black or white until it can be read on the background.
function readableOn(color, background, towards) {
  for (let step = 0; step <= 20; step++) {
    const t = step / 20;
    const mixed = hex(rgb(color).map((v, i) => v + (rgb(towards)[i] - v) * t));
    if (contrast(mixed, background) >= 4.5) return mixed;
  }
  return towards;
}

export function themeColors(color) {
  return {
    band: color,
    onBand: contrast(color, "#ffffff") >= contrast(color, "#000000") ? "#ffffff" : "#000000",
    accentLight: readableOn(color, PAPER.light.paper, "#000000"),
    // The card is the lighter of the two dark surfaces, so it is the harder one.
    accentDark: readableOn(color, PAPER.dark.card, "#ffffff"),
  };
}
