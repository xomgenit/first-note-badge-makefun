// D2 — "A tanpa header, semua diperbesar"
// FIRST NOTE: Badge Presentation Sprint — entry.png 1024x1024
// Pure Node.js built-ins only (node:fs, node:path, node:zlib). Deterministic.
// Renders a passport-style badge presentation: ivory background, no navy header,
// big PSYREN.AI + Prelude Pass No. 590, red rectangular double-ring FIRST NOTE
// stamp, 8 full-width melody tiles, contour line, footer.
// Usage: node main.ts   (output dir from MAKEFUN_OUTPUT_DIR || OUTPUT_DIR || ./output)

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const IVORY: [number, number, number] = [247, 241, 222];
const NAVY: [number, number, number] = [31, 42, 68];
const RED: [number, number, number] = [179, 39, 46];
const GOLD: [number, number, number] = [176, 141, 46];
const OLIVE: [number, number, number] = [122, 115, 85];
const FRAME: [number, number, number] = [201, 191, 163];

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 cells, "1" = on, "0" = off. Written from scratch.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": [".....", ".....", ".....", ".....", ".....", ".11..", ".11.."],
  ",": [".....", ".....", ".....", ".....", ".11..", "..1..", ".1..."],
  "-": [".....", ".....", ".....", ".111.", ".....", ".....", "....."],
  "/": ["....1", "...1.", "...1.", "..1..", ".1...", ".1...", "1...."],
  "(": ["...1.", "..1..", ".1...", ".1...", ".1...", "..1..", "...1."],
  ")": [".1...", "..1..", "...1.", "...1.", "...1.", "..1..", ".1..."],
  "—": [".....", ".....", ".....", "11111", ".....", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

// ---------------------------------------------------------------- canvas
const buf = Buffer.alloc(W * H * 4);
function setPixel(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
  buf[i + 3] = 255;
}
function fillRect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 4;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      buf[i + 3] = 255;
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let yy = cy - r; yy <= cy + r; yy++) {
    const dy = yy - cy;
    const dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    fillRect(cx - dx, yy, dx * 2 + 1, 1, c);
  }
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: [number, number, number]): void {
  for (let yy = cy - ry; yy <= cy + ry; yy++) {
    const dy = (yy - cy) / ry;
    const dx = Math.floor(rx * Math.sqrt(Math.max(0, 1 - dy * dy)));
    fillRect(cx - dx, yy, dx * 2 + 1, 1, c);
  }
}
// Membership test for a rounded rectangle.
function inRoundRect(x: number, y: number, w: number, h: number, r: number, px: number, py: number): boolean {
  if (px < x || px >= x + w || py < y || py >= y + h) return false;
  const cx = px < x + r ? x + r : px >= x + w - r ? x + w - r - 1 : px;
  const cy = py < y + r ? y + r : py >= y + h - r ? y + h - r - 1 : py;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}
function fillRoundRect(x: number, y: number, w: number, h: number, r: number, c: [number, number, number]): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (inRoundRect(x, y, w, h, r, xx, yy)) setPixel(xx, yy, c);
    }
  }
}
// Rounded-rect ring: outer fill, then inner fill with background colour.
function strokeRoundRect(
  x: number, y: number, w: number, h: number, r: number,
  thickness: number, c: [number, number, number], bg: [number, number, number],
): void {
  fillRoundRect(x, y, w, h, r, c);
  fillRoundRect(x + thickness, y + thickness, w - thickness * 2, h - thickness * 2, Math.max(0, r - thickness), bg);
}
function drawLine(x0: number, y0: number, x1: number, y1: number, thickness: number, c: [number, number, number]): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const half = Math.floor(thickness / 2);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    fillRect(x - half, y - half, thickness, thickness, c);
  }
}

// ---------------------------------------------------------------- text
function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}
function drawText(text: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  let cx = x;
  for (const ch of text) {
    const glyph = FONT[ch] ?? FONT[" "];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "1") {
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(text: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  drawText(text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c);
}

// Small eighth-note icon (head + stem + beam), red. Compact so it keeps
// >=12px clearance from the inner ring above and from FIRST NOTE below.
function drawNoteIcon(cx: number, top: number, c: [number, number, number]): void {
  fillEllipse(cx - 12, top + 24, 9, 6, c); // note head
  fillRect(cx - 5, top, 4, 26, c); // stem
  fillRect(cx - 5, top, 20, 5, c); // beam
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- render
function render(): void {
  // Background: ivory full-bleed.
  fillRect(0, 0, W, H, IVORY);
  // Subtle double passport frame.
  fillRect(22, 22, W - 44, 2, FRAME);
  fillRect(22, H - 24, W - 44, 2, FRAME);
  fillRect(22, 22, 2, H - 44, FRAME);
  fillRect(W - 24, 22, 2, H - 44, FRAME);
  fillRect(30, 30, W - 60, 1, FRAME);
  fillRect(30, H - 31, W - 60, 1, FRAME);
  fillRect(30, 30, 1, H - 60, FRAME);
  fillRect(W - 31, 30, 1, H - 60, FRAME);

  // --- Top caption: DETAIL PASSPORT, gold rules left/right (no navy bar).
  drawTextCentered("DETAIL PASSPORT", 512, 60, 4, NAVY);
  fillRect(190, 72, 120, 3, GOLD);
  fillRect(714, 72, 120, 3, GOLD);

  // --- Name, big navy (cap height 77px = scale 11).
  drawTextCentered("PSYREN.AI", 512, 112, 11, NAVY);

  // --- Prelude Pass line (cap height 35px = scale 5), 590 in red.
  const passW = textWidth("PRELUDE PASS NO. 590", 5);
  const passX = Math.floor((W - passW) / 2);
  drawText("PRELUDE PASS NO. ", passX, 210, 5, NAVY);
  drawText("590", passX + textWidth("PRELUDE PASS NO. ", 5), 210, 5, RED);

  // --- Red rectangular double-ring stamp, ~88% wide (x 62..962, y 274..594).
  const SX = 62;
  const SY = 274;
  const SW = 900;
  const SH = 320;
  strokeRoundRect(SX, SY, SW, SH, 30, 6, RED, IVORY); // outer ring, 6px
  strokeRoundRect(SX + 16, SY + 16, SW - 32, SH - 32, 22, 3, RED, IVORY); // inner ring, 3px
  // Inner-ring inner edge: x 81..943, y 293..575. All content keeps >=12px clearance.
  drawNoteIcon(512, 306, RED); // note icon, y 306..336 (13px below ring, 8px above FIRST NOTE)
  drawTextCentered("FIRST NOTE", 512, 344, 13, RED); // cap height 91, y 344..435
  drawTextCentered("SOUNDCHECK — DAY 1", 512, 456, 5, NAVY); // y 456..491
  drawTextCentered("BADGE", 512, 512, 4, RED); // y 512..540

  // --- Melody label.
  drawTextCentered("8-NOTE MELODY", 512, 622, 4, OLIVE);

  // --- 8 melody tiles, full width below the stamp.
  const notes = ["E4", "A4", "G5", "G5", "G5", "C5", "D5", "G4"];
  const beats = ["1/2", "1", "1", "1", "1/2", "1", "1", "1/2"];
  const tileW = 107;
  const tileGap = 10;
  const tileX0 = 49;
  const tileY = 666;
  const tileH = 130;
  for (let i = 0; i < 8; i++) {
    const tx = tileX0 + i * (tileW + tileGap);
    strokeRoundRect(tx, tileY, tileW, tileH, 10, 2, NAVY, IVORY);
    drawTextCentered(notes[i], tx + Math.floor(tileW / 2), tileY + 16, 6, NAVY); // cap 42px
    drawTextCentered(beats[i], tx + Math.floor(tileW / 2), tileY + 78, 5, RED); // cap 35px
  }

  // --- Melody contour: thin navy polyline + red dots at tile centres.
  const pitch: Record<string, number> = { E4: 64, A4: 69, G5: 79, C5: 72, D5: 74, G4: 67 };
  const centres: number[] = [];
  for (let i = 0; i < 8; i++) centres.push(tileX0 + i * (tileW + tileGap) + Math.floor(tileW / 2));
  const contourY = notes.map((n) => 852 - (pitch[n] - 64) * 3);
  for (let i = 0; i < 7; i++) {
    drawLine(centres[i], contourY[i], centres[i + 1], contourY[i + 1], 3, NAVY);
  }
  for (let i = 0; i < 8; i++) fillCircle(centres[i], contourY[i], 6, RED);
  fillRect(tileX0, 868, 8 * tileW + 7 * tileGap, 2, GOLD); // thin gold baseline

  // --- Footer.
  drawTextCentered("MELODY NO. 590 — REGISTERED 28 NOV 2026", 512, 928, 4, OLIVE);
}

// ---------------------------------------------------------------- main
const outDir = process.env.MAKEFUN_OUTPUT_DIR || process.env.OUTPUT_DIR || "./output";
fs.mkdirSync(outDir, { recursive: true });
render();
const png = encodePNG();
const outPath = path.join(outDir, "entry.png");
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes)`);
