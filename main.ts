// news-image-20261129 — sums up Sunday 29 November 2026 in one image.
// Pure Node 22, standard library only. Renders a newspaper front page
// (masthead + lead earthquake story + six more stories) to /output/entry.png
// as a deterministic PNG. No network, no randomness, no external files.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette -------------------------------------------------------------
const PAPER = [246, 241, 230];
const INK = [22, 26, 34];
const NAVY = [20, 38, 63];
const GOLD = [201, 162, 39];
const RED = [178, 34, 34];
const SKY1 = [255, 190, 120];
const SKY2 = [232, 120, 90];
const SKY3 = [96, 62, 110];
const GROUND = [58, 40, 30];
const WHITE = [255, 255, 255];
const TILE_BG = [255, 255, 255];
const MUTED = [90, 88, 80];

// ---- raster --------------------------------------------------------------
const px = new Uint8Array(W * H * 3);
function fill(x0: number, y0: number, x1: number, y1: number, c: number[]) {
  x0 = Math.max(0, x0); y0 = Math.max(0, y0);
  x1 = Math.min(W, x1); y1 = Math.min(H, y1);
  for (let y = y0; y < y1; y++) {
    let o = (y * W + x0) * 3;
    for (let x = x0; x < x1; x++, o += 3) { px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; }
  }
}
function setPx(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[], w = 1) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + (dx * i) / n), y = Math.round(y0 + (dy * i) / n);
    for (let a = -((w - 1) >> 1); a <= w >> 1; a++)
      for (let b = -((w - 1) >> 1); b <= w >> 1; b++) setPx(x + a, y + b, c);
  }
}
function circle(cx: number, cy: number, r: number, c: number[]) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
    if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function ring(cx: number, cy: number, r: number, c: number[], w = 3) {
  for (let a = 0; a < 360; a += 1) {
    const t = (a * Math.PI) / 180;
    for (let k = 0; k < w; k++)
      setPx(Math.round(cx + (r - k) * Math.cos(t)), Math.round(cy + (r - k) * Math.sin(t)), c);
  }
}

// ---- 5x7 bitmap font (uppercase) -----------------------------------------
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  ".": [0, 0, 0, 0, 0, 12, 12], ",": [0, 0, 0, 0, 12, 4, 8],
  ":": [0, 12, 12, 0, 12, 12, 0], ";": [0, 12, 12, 0, 12, 4, 8],
  "-": [0, 0, 0, 14, 0, 0, 0], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], "/": [1, 1, 2, 4, 8, 16, 16],
  "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8],
  "&": [12, 18, 20, 8, 21, 18, 13], "%": [25, 25, 2, 4, 8, 19, 19],
  "+": [0, 4, 4, 31, 4, 4, 0], "'": [4, 4, 8, 0, 0, 0, 0],
  " ": [0, 0, 0, 0, 0, 0, 0],
};
function textWidth(s: string, sc: number) { return s.length * 6 * sc - sc; }
function drawText(x: number, y: number, s: string, sc: number, c: number[]) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if ((g[r] >> (4 - col)) & 1) fill(cx + col * sc, y + r * sc, cx + (col + 1) * sc, y + (r + 1) * sc, c);
    cx += 6 * sc;
  }
  return cx;
}
function drawCentered(y: number, s: string, sc: number, c: number[]) {
  drawText(Math.round((W - textWidth(s, sc)) / 2), y, s, sc, c);
}
function wrap(s: string, maxW: number, sc: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textWidth(t, sc) <= maxW) cur = t;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- PNG encode ----------------------------------------------------------
function crc32(buf: Buffer): number {
  let c: number, table: number[] | undefined;
  const t: number[] = (crc32 as any)._t ?? ((crc32 as any)._t = (() => {
    const arr: number[] = [];
    for (let n = 0; n < 256; n++) {
      let v = n;
      for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
      arr[n] = v >>> 0;
    }
    return arr;
  })());
  void table; void c;
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = t[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- scene: masthead -----------------------------------------------------
fill(0, 0, W, H, PAPER);
fill(0, 0, W, 108, NAVY);
fill(0, 104, W, 108, GOLD);
drawCentered(14, "THE WORLD IN ONE DAY", 6, WHITE);
drawCentered(66, "SUNDAY, 29 NOVEMBER 2026", 3, GOLD);

// ---- lead story: California earthquake -----------------------------------
// Panel 124-540: dusk scene 124-420 (sky, skyline, cracked ground with
// seismograph trace), white headline strip 420-540.
const LX = 24, LY = 124, LW = 976, LH = 416;
// dusk sky bands
fill(LX, LY, LX + LW, LY + 76, SKY1);
fill(LX, LY + 76, LX + LW, LY + 136, SKY2);
fill(LX, LY + 136, LX + LW, LY + 176, SKY3);
// low sun
circle(LX + 830, LY + 96, 52, [255, 236, 170]);
ring(LX + 830, LY + 96, 62, [255, 236, 170], 3);
// skyline silhouette (Los Angeles), base at LY+176
const skyline: [number, number, number][] = [
  [0, 190, 60], [70, 150, 46], [126, 205, 70], [206, 165, 40], [256, 225, 84],
  [350, 140, 52], [412, 190, 60], [482, 160, 44], [536, 215, 72], [618, 175, 48],
  [676, 130, 56], [742, 200, 66], [818, 155, 44], [872, 205, 60], [942, 175, 34],
];
for (const [bx, bh, bw] of skyline) {
  const top = LY + 176 - Math.round(bh * 0.62);
  fill(LX + bx, top, LX + bx + bw, LY + 176, [38, 30, 46]);
  // lit windows
  for (let wy = top + 12; wy < LY + 168; wy += 18)
    for (let wx = LX + bx + 8; wx < LX + bx + bw - 6; wx += 16)
      if (((wx * 7 + wy * 13) % 5) < 2) fill(wx, wy, wx + 5, wy + 7, GOLD);
}
// cracked ground
fill(LX, LY + 176, LX + LW, LY + 296, GROUND);
line(LX + 60, LY + 206, LX + 300, LY + 256, [20, 14, 10], 5);
line(LX + 300, LY + 256, LX + 420, LY + 226, [20, 14, 10], 5);
line(LX + 420, LY + 226, LX + 640, LY + 276, [20, 14, 10], 5);
line(LX + 640, LY + 276, LX + 900, LY + 221, [20, 14, 10], 5);
line(LX + 300, LY + 256, LX + 330, LY + 291, [20, 14, 10], 3);
line(LX + 640, LY + 276, LX + 610, LY + 291, [20, 14, 10], 3);
// seismograph trace across the ground
let sx = LX + 40, sy = LY + 224;
const trace: [number, number][] = [
  [90, 0], [40, -6], [50, 8], [30, -34], [26, 46], [30, -52], [26, 60],
  [30, -44], [28, 30], [40, -12], [60, 6], [70, 0], [50, -4], [60, 4], [80, 0],
];
for (const [dx, dy] of trace) {
  line(sx, sy, sx + dx, sy + dy, RED, 4);
  sx += dx; sy += dy;
}
// magnitude badge
fill(LX + 36, LY + 26, LX + 216, LY + 96, RED);
drawText(LX + 52, LY + 40, "M 5.0", 5, WHITE);
// lead headline strip
fill(LX, LY + 296, LX + LW, LY + LH, WHITE);
fill(LX, LY + 296, LX + LW, LY + 300, INK);
drawText(LX + 20, LY + 318, "EARTHQUAKE RATTLES SOUTHERN CALIFORNIA", 4, INK);
drawText(LX + 20, LY + 360, "Magnitude 5.0 offshore - tremors felt across Los Angeles", 2, MUTED);

// ---- story tiles ---------------------------------------------------------
interface Tile { kicker: string; color: number[]; headline: string; icon: string; }
const tiles: Tile[] = [
  { kicker: "ISRAEL", color: [26, 84, 144], headline: "NETANYAHU OFFERS RIVAL FIRST TURN AS PM IN UNITY GOVERNMENT", icon: "podium" },
  { kicker: "SPAIN VOTES", color: [178, 34, 34], headline: "SPAIN GOES TO THE POLLS IN GENERAL ELECTION", icon: "ballot" },
  { kicker: "NEW ZEALAND", color: [34, 110, 72], headline: "ELECTION DEADLOCK MAKES OUTSIDER KINGMAKER", icon: "parliament" },
  { kicker: "DAVIS CUP", color: [26, 84, 144], headline: "ALCARAZ POWERS SPAIN INTO FINAL, 2-0 OVER BRITAIN", icon: "tennis" },
  { kicker: "AFGHANISTAN", color: [120, 60, 20], headline: "BLAST AT SCHOOL IN THE EAST KILLS AT LEAST 10", icon: "school" },
  { kicker: "NEW YORK", color: [178, 34, 34], headline: "MACY'S 100TH PARADE GOES AHEAD AFTER STORM DELAY", icon: "balloon" },
];
function drawIcon(kind: string, x: number, y: number, c: number[]) {
  if (kind === "podium") {
    // two speakers at lecterns, facing each other
    circle(x + 13, y + 14, 9, c); circle(x + 53, y + 14, 9, c);
    fill(x, y + 30, x + 26, y + 70, c); fill(x + 40, y + 30, x + 66, y + 70, c);
    fill(x + 4, y + 40, x + 22, y + 46, GOLD); fill(x + 44, y + 40, x + 62, y + 46, GOLD);
  } else if (kind === "ballot") {
    fill(x, y + 24, x + 66, y + 70, c);
    line(x + 18, y + 48, x + 30, y + 60, WHITE, 5); line(x + 30, y + 60, x + 52, y + 32, WHITE, 5);
    fill(x + 8, y + 8, x + 58, y + 20, [255, 255, 255]);
    line(x + 8, y + 8, x + 58, y + 8, INK, 2);
  } else if (kind === "parliament") {
    fill(x, y + 12, x + 66, y + 20, c);
    for (let i = 0; i < 4; i++) fill(x + 4 + i * 16, y + 20, x + 12 + i * 16, y + 62, c);
    fill(x, y + 62, x + 66, y + 70, c);
  } else if (kind === "tennis") {
    circle(x + 33, y + 35, 32, [200, 220, 60]);
    ring(x + 33, y + 35, 32, INK, 3);
    line(x + 12, y + 12, x + 30, y + 35, WHITE, 4); line(x + 12, y + 58, x + 30, y + 35, WHITE, 4);
  } else if (kind === "school") {
    fill(x + 6, y + 30, x + 60, y + 70, c);
    line(x, y + 30, x + 33, y + 8, c, 5); line(x + 33, y + 8, x + 66, y + 30, c, 5);
    fill(x + 26, y + 48, x + 40, y + 70, PAPER);
  } else if (kind === "balloon") {
    circle(x + 33, y + 28, 26, c);
    line(x + 33, y + 54, x + 33, y + 70, INK, 3);
    fill(x + 24, y + 12, x + 42, y + 20, [255, 255, 255]);
  }
}
const TX = 24, TY = 556, TW = 312, TH = 196, GAP = 20;
tiles.forEach((t, i) => {
  const col = i % 3, row = Math.floor(i / 3);
  const x = TX + col * (TW + GAP), y = TY + row * (TH + GAP);
  fill(x, y, x + TW, y + TH, TILE_BG);
  fill(x, y, x + TW, y + 4, t.color);
  fill(x, y, x + 4, y + TH, t.color);
  drawIcon(t.icon, x + 14, y + 14, t.color);
  drawText(x + 96, y + 20, t.kicker, 2, t.color);
  line(x + 96, y + 44, x + TW - 14, y + 44, t.color, 2);
  const lines = wrap(t.headline, TW - 28, 2);
  lines.slice(0, 4).forEach((ln, li) => drawText(x + 14, y + 100 + li * 20, ln, 2, INK));
});

// ---- footer --------------------------------------------------------------
fill(0, 984, W, H, NAVY);
drawCentered(994, "29 NOVEMBER 2026 - THE WORLD'S NEWS IN ONE IMAGE", 2, GOLD);

// ---- write ---------------------------------------------------------------
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/entry.png`, encodePNG());
