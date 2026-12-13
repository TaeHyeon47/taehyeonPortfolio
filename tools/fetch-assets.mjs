// Downloads third-party art into tools/.cache/dl (gitignored) and verifies SHA-256 pins.
// Re-run safely: files that already match their pin are skipped.
// Usage: node tools/fetch-assets.mjs [--update-pins]
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DL = join(ROOT, 'tools/.cache/dl');
const PINS = join(ROOT, 'tools/assets.lock.json');

const ELIZA_SHA = 'f07f7f5892e67c932c68f70bb04472f2c64e46bc';
const eliza = (path) => `https://raw.githubusercontent.com/ElizaWy/LPC/${ELIZA_SHA}/${encodeURI(path)}`;
const oga = (file) => `https://opengameart.org/sites/default/files/${file}`;

/** Every asset here must also be listed in tools/credits.sources.json. */
export const ASSETS = [
  {
    id: 'lpc-exterior',
    url: 'https://opengameart.org/sites/default/files/lpc-revised-exterior-tilesets.zip',
    file: 'lpc-revised-exterior-tilesets.zip',
    unzipTo: 'exterior',
  },
  { id: 'eliza-door', url: eliza('Structure/Doors/32x64px Doors/15 Panel Door A.png'), file: 'eliza/door-15-panel-a.png' },
  { id: 'eliza-doorframe', url: eliza('Structure/Doors/32x64px Doors/Doorframe A.png'), file: 'eliza/doorframe-a.png' },
  { id: 'eliza-sign-bg', url: eliza('Structure/Signs/Sign Backgrounds A.png'), file: 'eliza/sign-backgrounds-a.png' },
  { id: 'eliza-sign-icons', url: eliza('Structure/Signs/Sign Icons A.png'), file: 'eliza/sign-icons-a.png' },
  { id: 'eliza-windows', url: eliza('Structure/Windows/Ornamental Windows A.png'), file: 'eliza/ornamental-windows-a.png' },
  { id: 'eliza-awnings', url: eliza('Structure/Windows/Window Awnings A.png'), file: 'eliza/window-awnings-a.png' },
  // living village: animals, cars, modern street
  { id: 'rabbit', url: oga('rabbit_3.png'), file: 'animals/rabbit.png' },
  { id: 'cat-rat-dog', url: oga('lpccatratdog_0.png'), file: 'animals/cat-rat-dog.png' },
  { id: 'cars', url: oga('carsskorpiosall_2.png'), file: 'cars/cars-all.png' },
  { id: 'modern-streets', url: oga('lpc_modern_streets.zip'), file: 'streets/lpc_modern_streets.zip', unzipTo: 'streets' },
  {
    id: 'neodgm',
    url: 'https://cdn.jsdelivr.net/gh/neodgm/neodgm-webfont@1.601/neodgm/neodgm.woff2',
    file: 'fonts/neodgm.woff2',
    publish: 'public/assets/fonts/neodgm.woff2',
  },
  {
    id: 'neodgm-license',
    url: 'https://cdn.jsdelivr.net/gh/neodgm/neodgm@1.601/LICENSE.txt',
    file: 'fonts/neodgm-OFL.txt',
    publish: 'public/assets/fonts/OFL-neodgm.txt',
  },
];

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

async function main() {
  const updatePins = process.argv.includes('--update-pins');
  const pins = existsSync(PINS) ? JSON.parse(readFileSync(PINS, 'utf8')) : {};
  let changed = false;

  for (const a of ASSETS) {
    const dest = join(DL, a.file);
    mkdirSync(dirname(dest), { recursive: true });
    if (existsSync(dest) && pins[a.id] === sha256(readFileSync(dest))) {
      console.log(`✓ ${a.id} (cached)`);
    } else {
      const res = await fetch(a.url);
      if (!res.ok) throw new Error(`${a.id}: HTTP ${res.status} ${a.url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const hash = sha256(buf);
      if (pins[a.id] && pins[a.id] !== hash && !updatePins) {
        throw new Error(
          `${a.id}: SHA-256 mismatch (pinned ${pins[a.id]}, got ${hash}). Re-run with --update-pins after reviewing the new file.`,
        );
      }
      if (pins[a.id] !== hash) {
        pins[a.id] = hash;
        changed = true;
      }
      writeFileSync(dest, buf);
      console.log(`↓ ${a.id} ${buf.length} B`);
    }
    if (a.unzipTo) execFileSync('unzip', ['-o', '-q', dest, '-d', join(DL, a.unzipTo)]);
    if (a.publish) {
      mkdirSync(dirname(join(ROOT, a.publish)), { recursive: true });
      copyFileSync(dest, join(ROOT, a.publish));
    }
  }

  if (changed) {
    writeFileSync(PINS, JSON.stringify(pins, null, 2) + '\n');
    console.log(`pins written to ${PINS}`);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
