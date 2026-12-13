// Produces web images:
//  - project images (originals from jotaehyeon.com, kept in tools/source-images/projects) → public/assets/projects/*.webp
//  - village overview (landing background, minimap, CRT map) → public/assets/village-overview.webp
//  - favicon from the player sprite → public/favicon.png
// Usage: node tools/optimize-images.mjs [--skip-projects]   (run after map:build and assets:character)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const SOURCE = join(ROOT, 'tools/source-images/projects');

// File names are the image ids used in src/content/resume.ko.ts (assets/projects/<id>.webp).
const sources = process.argv.includes('--skip-projects') ? [] : readdirSync(SOURCE).filter((f) => /\.(jpe?g|png)$/i.test(f));

mkdirSync(join(PUBLIC, 'assets/projects'), { recursive: true });
for (const file of sources) {
  const name = basename(file).replace(/\.[^.]+$/, '');
  const out = join(PUBLIC, 'assets/projects', `${name}.webp`);
  await sharp(join(SOURCE, file)).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`${file} → ${name}.webp (${meta.width}×${meta.height}, ${statSync(out).size} B)`);
}

// Village overview: the generated map, half size (landing background, minimap, big map).
const preview = join(ROOT, 'tools/.cache/preview/village-half.png');
execFileSync('node', [join(ROOT, 'tools/map/render-preview.mjs'), join(PUBLIC, 'assets/maps/village.tmj'), preview, '--scale', '0.5'], {
  stdio: 'inherit',
});
await sharp(preview).webp({ quality: 80 }).toFile(join(PUBLIC, 'assets/village-overview.webp'));
console.log('village-overview.webp');

// Favicon: face of the front-facing idle frame (row 6 of player.png).
await sharp(join(PUBLIC, 'assets/characters/player.png'))
  .extract({ left: 16, top: 6 * 64 + 8, width: 32, height: 32 })
  .resize(64, 64, { kernel: 'nearest' })
  .png()
  .toFile(join(PUBLIC, 'favicon.png'));
console.log('favicon.png');
