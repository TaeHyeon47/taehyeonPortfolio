// Builds the player and villager sprite sheets by driving the official Universal LPC Spritesheet
// Character Generator in headless Chromium (Playwright), so colours/recolours match the website exactly.
// The generator's own code (GPL-3.0) is only used as a tool here and never shipped.
//
// Outputs (per character in character.config.json):
//   public/assets/characters/<id>.png   walk (rows 8–11) + idle (rows 22–25), 832×512, 64×64 frames
//   tools/character/state/<id>.json     full generator state, for reproducibility
//   tools/character/credits.csv         merged per-layer authors/licenses (read by build-credits)
// Usage: node tools/character/make-character.mjs [id ...]   (no ids = all)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { csvField, parseCsv } from '../lib/csv.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../..');
const CACHE = join(ROOT, 'tools/.cache/character');
const FRAME = 64;
const COLUMNS = 13;

const config = JSON.parse(readFileSync(join(HERE, 'character.config.json'), 'utf8'));
const only = process.argv.slice(2);
const characters = config.characters.filter((c) => !only.length || only.includes(c.id));
mkdirSync(CACHE, { recursive: true });
mkdirSync(join(HERE, 'state'), { recursive: true });

async function build(page, character) {
  await page.goto('about:blank');
  await page.goto(`${config.generatorUrl}#${character.hash}`, { waitUntil: 'networkidle', timeout: 120_000 });
  await page.getByRole('button', { name: 'Spritesheet (PNG)' }).waitFor();
  await page.waitForTimeout(2500); // let the preview finish compositing

  // The app rewrites the hash with what it understood; anything missing was not recognised.
  const wanted = new URLSearchParams(character.hash);
  const got = new URLSearchParams((await page.evaluate(() => location.hash)).slice(1));
  const dropped = [...wanted.keys()].filter((k) => got.get(k) !== wanted.get(k));
  if (dropped.length) {
    throw new Error(
      `${character.id}: generator did not accept ${dropped.map((k) => `${k}=${wanted.get(k)} (got ${got.get(k)})`).join(', ')}`,
    );
  }

  const download = async (label, file) => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: label }).click()]);
    const path = join(CACHE, file);
    await dl.saveAs(path);
    return path;
  };
  const sheetPath = await download('Spritesheet (PNG)', `${character.id}-spritesheet.png`);
  const creditsPath = await download('Credits (CSV)', `${character.id}-credits.csv`);
  await page.getByRole('button', { name: 'Export to Clipboard (JSON)' }).click();
  const stateJson = await page.evaluate(() => navigator.clipboard.readText());

  // ---- crop walk + idle rows
  const meta = await sharp(sheetPath).metadata();
  if (meta.width !== FRAME * COLUMNS || meta.height < FRAME * 46) {
    throw new Error(`${character.id}: unexpected sheet size ${meta.width}×${meta.height}`);
  }
  const band = (from, to) =>
    sharp(sheetPath)
      .extract({ left: 0, top: from * FRAME, width: meta.width, height: (to - from + 1) * FRAME })
      .toBuffer();
  const walk = await band(...config.rows.walk);
  const idle = await band(...config.rows.idle);
  const out = join(ROOT, `public/assets/characters/${character.id}.png`);
  mkdirSync(dirname(out), { recursive: true });
  await sharp({ create: { width: meta.width, height: FRAME * 8, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: walk, top: 0, left: 0 },
      { input: idle, top: FRAME * 4, left: 0 },
    ])
    .png({ compressionLevel: 9, palette: true })
    .toFile(out);

  // ---- licences: every layer must offer a non-GPL option
  const [header, ...rows] = parseCsv(readFileSync(creditsPath, 'utf8'));
  const lic = header.indexOf('licenses');
  const bad = rows.filter((r) => !/CC0|OGA-BY|CC-BY/.test(r[lic]));
  if (bad.length) throw new Error(`${character.id}: layers without a non-GPL licence option:\n${bad.map((r) => r[0]).join('\n')}`);
  const shareAlikeOnly = rows.filter((r) => !/CC0|OGA-BY|CC-BY(?!-SA)/.test(r[lic]));

  writeFileSync(join(HERE, 'state', `${character.id}.json`), JSON.stringify(JSON.parse(stateJson), null, 2) + '\n');
  console.log(
    `${character.id} → ${out} (${rows.length} layers${shareAlikeOnly.length ? `, ${shareAlikeOnly.length} CC-BY-SA-only` : ', attribution-only'})`,
  );
  return { header, rows };
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  for (const c of characters) await build(page, c);

  // Merge credits of ALL configured characters (re-reading cached CSVs of the ones not rebuilt now).
  const merged = new Map();
  let header;
  for (const c of config.characters) {
    const [h, ...rows] = parseCsv(readFileSync(join(CACHE, `${c.id}-credits.csv`), 'utf8'));
    header ??= h;
    for (const r of rows) merged.set(r[0], r);
  }
  const csv =
    [header, ...[...merged.values()].sort((a, b) => a[0].localeCompare(b[0]))].map((r) => r.map(csvField).join(',')).join('\n') + '\n';
  writeFileSync(join(HERE, 'credits.csv'), csv);
  console.log(`credits: ${merged.size} unique layers across ${config.characters.length} characters`);
} finally {
  await browser.close();
}
