// Renders a TMJ map to PNG (no Tiled needed) so layouts can be reviewed as images.
// Usage: node tools/map/render-preview.mjs [map.tmj] [out.png] [--debug] [--crop x,y,w,h] [--scale n]
//   --debug  overlays the Collision layer (red) and object rectangles (yellow)
import { dirname, join, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FLIP_MASK = 0x1fffffff;

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args.splice(i, 2)[1];
};
const debug = args.includes('--debug');
const crop = flag('--crop')?.split(',').map(Number);
const scale = Number(flag('--scale') ?? 1);
const positional = args.filter((a) => !a.startsWith('--'));
const mapPath = resolve(positional[0] ?? join(ROOT, 'public/assets/maps/village.tmj'));
const outPath = resolve(positional[1] ?? join(ROOT, 'tools/.cache/preview/village.png'));

const map = JSON.parse(readFileSync(mapPath, 'utf8'));
const tw = map.tilewidth,
  th = map.tileheight;
const W = map.width * tw,
  H = map.height * th;

const sheets = await Promise.all(
  map.tilesets.map(async (ts) => {
    const { data, info } = await sharp(resolve(dirname(mapPath), ts.image))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { ...ts, pixels: data, pw: info.width };
  }),
);
const sheetFor = (gid) => {
  for (let i = sheets.length - 1; i >= 0; i--) if (gid >= sheets[i].firstgid) return sheets[i];
  return undefined;
};

const out = Buffer.alloc(W * H * 4);
const blit = (sheet, local, dx, dy, tint) => {
  const sx = (local % sheet.columns) * tw,
    sy = Math.floor(local / sheet.columns) * th;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const si = ((sy + y) * sheet.pw + sx + x) * 4;
      let a = sheet.pixels[si + 3] / 255;
      if (a === 0) continue;
      const di = ((dy + y) * W + dx + x) * 4;
      const src = tint ?? [sheet.pixels[si], sheet.pixels[si + 1], sheet.pixels[si + 2]];
      if (tint) a = 0.45;
      for (let c = 0; c < 3; c++) out[di + c] = Math.round(src[c] * a + out[di + c] * (1 - a));
      out[di + 3] = 255;
    }
  }
};

for (const layer of map.layers) {
  if (layer.type !== 'tilelayer') continue;
  const isCollision = layer.name === 'Collision';
  if (!layer.visible && !(debug && isCollision)) continue;
  for (let i = 0; i < layer.data.length; i++) {
    const gid = layer.data[i] & FLIP_MASK;
    if (!gid) continue;
    const sheet = sheetFor(gid);
    blit(sheet, gid - sheet.firstgid, (i % layer.width) * tw, Math.floor(i / layer.width) * th, isCollision ? [255, 0, 0] : undefined);
  }
}

let img = sharp(out, { raw: { width: W, height: H, channels: 4 } });
if (debug) {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  for (const layer of map.layers.filter((l) => l.type === 'objectgroup')) {
    for (const o of layer.objects) {
      const w = o.width || 6,
        h = o.height || 6;
      svg += `<rect x="${o.x}" y="${o.y}" width="${w}" height="${h}" fill="rgba(255,255,0,0.15)" stroke="#ff0" stroke-width="2"/>`;
      svg += `<text x="${o.x + 2}" y="${o.y + 12}" font-size="11" font-family="monospace" fill="#ff0" stroke="#000" stroke-width="2" paint-order="stroke">${o.type}:${o.name}</text>`;
    }
  }
  svg += '</svg>';
  img = sharp(await img.png().toBuffer()).composite([{ input: Buffer.from(svg) }]);
}
let buf = await img.png().toBuffer();
if (crop)
  buf = await sharp(buf)
    .extract({ left: crop[0] * tw, top: crop[1] * th, width: crop[2] * tw, height: crop[3] * th })
    .png()
    .toBuffer();
if (scale !== 1) {
  const m = await sharp(buf).metadata();
  buf = await sharp(buf)
    .resize(Math.round(m.width * scale), Math.round(m.height * scale), { kernel: scale < 1 ? 'lanczos3' : 'nearest' })
    .png()
    .toBuffer();
}
const { mkdirSync, writeFileSync } = await import('node:fs');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, buf);
console.log(`preview → ${outPath}`);
