// QR Code encoder (ISO/IEC 18004), byte mode, versions 1 to 10, levels L, M, Q and H.
// Text is encoded as UTF-8. No dependencies.

const LEVELS = {
  // format bits, error correction codewords per block (v1..v10), number of blocks (v1..v10)
  L: { bits: 1, ecc: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], blocks: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4] },
  M: { bits: 0, ecc: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], blocks: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5] },
  Q: { bits: 3, ecc: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], blocks: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8] },
  H: { bits: 2, ecc: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28], blocks: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8] },
};
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const MAX_VERSION = 10;

function rawCodewords(v) {
  let bits = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const n = Math.floor(v / 7) + 2;
    bits -= (25 * n - 10) * n - 55;
    if (v >= 7) bits -= 36;
  }
  return Math.floor(bits / 8);
}

const dataCodewords = (v, level) => rawCodewords(v) - LEVELS[level].ecc[v - 1] * LEVELS[level].blocks[v - 1];
const countBits = (v) => (v < 10 ? 8 : 16);

/** Largest number of bytes that fits at this level. */
export function qrCapacity(level = "M") {
  return Math.floor((dataCodewords(MAX_VERSION, level) * 8 - 4 - countBits(MAX_VERSION)) / 8);
}

// Multiplication in GF(256) with the QR polynomial 0x11D.
function gfMul(a, b) {
  let r = 0;
  for (let i = 7; i >= 0; i--) {
    r = (r << 1) ^ ((r >>> 7) * 0x11d);
    r ^= ((b >>> i) & 1) * a;
  }
  return r;
}

function rsDivisor(degree) {
  const d = new Array(degree).fill(0);
  d[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      d[j] = gfMul(d[j], root);
      if (j + 1 < degree) d[j] ^= d[j + 1];
    }
    root = gfMul(root, 2);
  }
  return d;
}

function rsRemainder(data, divisor) {
  const r = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ r.shift();
    r.push(0);
    divisor.forEach((c, i) => { r[i] ^= gfMul(c, factor); });
  }
  return r;
}

function dataBytes(bytes, version, level) {
  const capacity = dataCodewords(version, level) * 8;
  const bits = [];
  const put = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(4, 4); // byte mode
  put(bytes.length, countBits(version));
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  return out;
}

// Split into blocks, add error correction and interleave.
function codewords(data, version, level) {
  const eccLen = LEVELS[level].ecc[version - 1];
  const count = LEVELS[level].blocks[version - 1];
  const raw = rawCodewords(version);
  const shortCount = count - (raw % count);
  const shortData = Math.floor(raw / count) - eccLen;
  const divisor = rsDivisor(eccLen);
  const blocks = [];
  let offset = 0;
  for (let i = 0; i < count; i++) {
    const len = shortData + (i < shortCount ? 0 : 1);
    const d = data.slice(offset, offset + len);
    offset += len;
    blocks.push({ d, e: rsRemainder(d, divisor) });
  }
  const out = [];
  for (let i = 0; i <= shortData; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
  for (let i = 0; i < eccLen; i++) for (const b of blocks) out.push(b.e[i]);
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function bch(value, poly, shift) {
  let rem = value;
  for (let i = 0; i < shift; i++) rem = (rem << 1) ^ ((rem >>> (shift - 1)) * poly);
  return (value << shift) | rem;
}

function drawFunctionPatterns(version) {
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => {
    modules[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
    }
  }
  const pos = ALIGN[version - 1];
  const last = pos.length - 1;
  pos.forEach((cx, i) => pos.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }));
  if (version >= 7) {
    const bits = bch(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  return { size, modules, fixed, set };
}

function drawFormat(grid, level, mask) {
  const { size, set } = grid;
  const bits = bch((LEVELS[level].bits << 3) | mask, 0x537, 10) ^ 0x5412;
  const bit = (i) => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
}

function drawData(grid, words) {
  const { size, modules, fixed } = grid;
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (fixed[y][x] || i >= words.length * 8) continue;
        modules[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
        i++;
      }
    }
  }
}

function applyMask(grid, mask) {
  const { size, modules, fixed } = grid;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[mask](x, y)) modules[y][x] = !modules[y][x];
  }
}

// Penalty score of the standard: long runs, 2x2 blocks, finder-like patterns and dark/light balance.
function penalty(modules) {
  const size = modules.length;
  const columns = modules.map((_, x) => modules.map((row) => row[x]));
  let score = 0;
  let dark = 0;
  for (const line of [...modules, ...columns]) {
    const s = line.map((m) => (m ? "1" : "0")).join("");
    for (const run of s.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
    score += 40 * ((`0000${s}0000`.match(/(?=00001011101|10111010000)/g) ?? []).length);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (modules[y][x]) dark++;
      if (x + 1 < size && y + 1 < size) {
        const m = modules[y][x];
        if (m === modules[y][x + 1] && m === modules[y + 1][x] && m === modules[y + 1][x + 1]) score += 3;
      }
    }
  }
  score += 10 * Math.max(0, Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1);
  return score;
}

/**
 * Encode text. Returns { version, level, mask, size, modules } where modules[y][x] is true for dark.
 * options: level ("L", "M", "Q", "H"), version (1..10, default: smallest that fits), mask (0..7).
 */
export function encodeQr(text, options = {}) {
  const level = options.level ?? "M";
  if (!Object.hasOwn(LEVELS, level)) throw new RangeError(`Unknown QR level: ${level}`);
  const bytes = new TextEncoder().encode(String(text));
  const fits = (v) => 4 + countBits(v) + bytes.length * 8 <= dataCodewords(v, level) * 8;
  let version = options.version;
  if (version === undefined) {
    version = 1;
    while (version <= MAX_VERSION && !fits(version)) version++;
  }
  if (!Number.isInteger(version) || version < 1 || version > MAX_VERSION || !fits(version)) {
    throw new RangeError(`Text is too long for this QR code: ${bytes.length} bytes, limit ${qrCapacity(level)} at level ${level}`);
  }
  const grid = drawFunctionPatterns(version);
  drawFormat(grid, level, 0); // reserve the format area before placing data
  drawData(grid, codewords(dataBytes(bytes, version, level), version, level));
  let mask = options.mask;
  if (mask === undefined) {
    let best = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(grid, m);
      drawFormat(grid, level, m);
      const score = penalty(grid.modules);
      if (score < best) {
        best = score;
        mask = m;
      }
      applyMask(grid, m); // undo
    }
  } else if (!Number.isInteger(mask) || mask < 0 || mask > 7) {
    throw new RangeError("QR mask must be 0 to 7");
  }
  applyMask(grid, mask);
  drawFormat(grid, level, mask);
  return { version, level, mask, size: grid.size, modules: grid.modules };
}

/** A standalone SVG: black modules on white with the 4 module quiet zone. */
export function qrSvg(text, options = {}) {
  const { size, modules } = encodeQr(text, options);
  const full = size + 8;
  let path = "";
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x + 4} ${y + 4}h1v1h-1z`;
  }));
  const label = String(options.label ?? "QR code").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" width="${full * 8}" height="${full * 8}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${full}" height="${full}" fill="#fff"/><path fill="#000" d="${path}"/></svg>`;
}
