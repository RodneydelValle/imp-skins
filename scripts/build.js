'use strict';
// Genera los archivos de tema, el ícono SVG de la barra lateral y el ícono PNG
// del Marketplace a partir de lib/skins.js. Ejecutar: node scripts/build.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const S = require('../lib/skins');

const root = path.join(__dirname, '..');
const out = (rel, data) => {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
  console.log('ok', rel);
};

const unidad = S.PRESETS.find(p => p.id === 'unidad06');
const papel = S.PRESETS.find(p => p.id === 'papel');
const json = o => JSON.stringify(o, null, 2) + '\n';

out('themes/unidad-06-8bit-color-theme.json', json(S.buildTheme(S.UNIDAD06, unidad.palette, true)));
out('themes/imp-skins-oscuro-color-theme.json', json(S.buildTheme(S.BASE_DARK, unidad.palette, true)));
out('themes/imp-skins-claro-color-theme.json', json(S.buildTheme(S.BASE_LIGHT, papel.palette, false)));

// Paleta de pintor en pixel art, 16x16: contorno redondo, 4 pocillos de pintura
// y el hueco del pulgar (todos cerrados, sin muescas en el borde).
const SPANS = { 1: [5, 10], 2: [3, 12], 3: [2, 13], 4: [1, 14], 5: [0, 15], 6: [0, 15], 7: [0, 15], 8: [0, 15],
  9: [0, 15], 10: [0, 15], 11: [1, 14], 12: [1, 14], 13: [2, 13], 14: [4, 11] };
const HOLES = [
  { x: 3, y: 4, w: 2, h: 2, paint: 'primary' },
  { x: 7, y: 3, w: 2, h: 2, paint: 'func' },
  { x: 11, y: 5, w: 2, h: 2, paint: 'number' },
  { x: 3, y: 8, w: 2, h: 2, paint: 'ok' },
  { x: 9, y: 10, w: 3, h: 2, paint: null }, // pulgar
];
const holeAt = (x, y) => HOLES.find(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h);
const GRID = Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => {
  const s = SPANS[y];
  return s && x >= s[0] && x <= s[1] && !holeAt(x, y) ? '#' : '.';
}).join(''));

// SVG monocromo para la barra de actividades (VS Code lo usa como máscara).
let rects = '';
GRID.forEach((row, y) => {
  const re = /#+/g;
  let m;
  while ((m = re.exec(row))) rects += `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"/>`;
});
out('media/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges" fill="#c5c5c5">${rects}</svg>\n`);

// PNG 128x128 para el Marketplace: marco naranjo, fondo azul y la paleta con pinturas.
const W = 128, CELL = 6, OFF = (W - 16 * CELL) / 2;
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const pal = unidad.palette;
function colorAt(px, py) {
  if (px < 8 || py < 8 || px >= W - 8 || py >= W - 8) return pal.accent;               // marco
  if (px < 12 || py < 12 || px >= W - 12 || py >= W - 12) return pal.bgDeep;           // borde interior
  const gx = Math.floor((px - OFF) / CELL), gy = Math.floor((py - OFF) / CELL);
  if (gx < 0 || gy < 0 || gx > 15 || gy > 15) return pal.bg;
  const hole = holeAt(gx, gy);
  if (hole && SPANS[gy]) return hole.paint ? pal[hole.paint] : pal.bg;
  return GRID[gy][gx] === '#' ? pal.accent : pal.bg;
}
const raw = Buffer.alloc((W * 4 + 1) * W);
for (let y = 0; y < W; y++) {
  raw[y * (W * 4 + 1)] = 0;
  for (let x = 0; x < W; x++) {
    const [r, g, b] = hexRgb(colorAt(x, y));
    const i = y * (W * 4 + 1) + 1 + x * 4;
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
  }
}
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = buf => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
out('media/logo.png', Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
]));

// Galería de ejemplo (para quien quiera montar una galería online).
out('gallery-example.json', json({ skins: S.PRESETS.map(S.toShareable) }));
