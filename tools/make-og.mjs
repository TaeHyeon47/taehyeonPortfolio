// Renders public/og-image.png (1200×600, 2:1 for KakaoTalk / Open Graph) with Playwright,
// using the real pixel font over a crop of the generated village.
// Usage: node tools/make-og.mjs   (after map:build)
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { profile } from '../src/content/resume.ko.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'tools/.cache/og');
mkdirSync(CACHE, { recursive: true });

const village = join(CACHE, 'village-full.png');
execFileSync('node', [join(ROOT, 'tools/map/render-preview.mjs'), join(ROOT, 'public/assets/maps/village.tmj'), village], {
  stdio: 'inherit',
});

const font = pathToFileURL(join(ROOT, 'public/assets/fonts/neodgm.woff2')).href;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: NeoDGM; src: url('${font}') format('woff2'); }
html, body { margin: 0; width: 1200px; height: 600px; overflow: hidden; }
body { background: url('${pathToFileURL(village).href}') -360px -40px no-repeat; image-rendering: pixelated; font-family: NeoDGM; }
.shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgb(20 25 38 / .92) 0%, rgb(20 25 38 / .78) 48%, rgb(20 25 38 / .1) 75%); }
.text { position: absolute; left: 72px; top: 150px; color: #fff; }
.eyebrow { color: #e7a73e; font-size: 32px; }
h1 { margin: 18px 0 8px; font-size: 96px; line-height: 1; font-weight: normal; }
.role { font-size: 48px; color: #e9dcc0; }
.lead { margin-top: 36px; font-size: 32px; color: #dfe4ee; }
</style></head><body><div class="shade"></div><div class="text">
<div class="eyebrow">${profile.nameEn}'s Village · Portfolio</div>
<h1>${profile.name}</h1>
<div class="role">${profile.role}</div>
<div class="lead">픽셀 마을을 걸으며 보는 이력서</div>
</div></body></html>`;
const page_ = join(CACHE, 'og.html');
writeFileSync(page_, html);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 600 } });
await page.goto(pathToFileURL(page_).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(ROOT, 'public/og-image.png') });
await browser.close();
console.log('og-image.png');
