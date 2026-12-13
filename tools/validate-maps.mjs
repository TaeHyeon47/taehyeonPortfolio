// Fails (exit 1) when a map breaks Phaser's loader rules or drifts from the content file.
// Usage: node tools/validate-maps.mjs [map.tmj ...]
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { interactions, places } from '../src/content/resume.ko.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_TEXTURE = 2048;
const REQUIRED_TILE_LAYERS = [
  'Ground',
  'Road',
  'RoadMarkings',
  'Decor',
  'Buildings',
  'BuildingDetail',
  'BuildingDetail2',
  'Above',
  'Collision',
];

const maps = process.argv.slice(2).length ? process.argv.slice(2) : [join(ROOT, 'public/assets/maps/village.tmj')];
const errors = [];

for (const mapPath of maps) {
  const fail = (msg) => errors.push(`${mapPath}: ${msg}`);
  const map = JSON.parse(readFileSync(mapPath, 'utf8'));

  if (map.orientation !== 'orthogonal' || map.infinite) fail('map must be orthogonal and finite');

  for (const ts of map.tilesets) {
    if (ts.source) fail(`tileset ${ts.source} is external — embed it (Phaser skips external tilesets)`);
    const img = resolve(dirname(mapPath), ts.image ?? '');
    if (!existsSync(img)) {
      fail(`tileset "${ts.name}" image missing: ${ts.image}`);
      continue;
    }
    const meta = await sharp(img).metadata();
    if (meta.width > MAX_TEXTURE || meta.height > MAX_TEXTURE)
      fail(`tileset "${ts.name}" is ${meta.width}×${meta.height} (> ${MAX_TEXTURE}px)`);
    if (meta.width !== ts.imagewidth || meta.height !== ts.imageheight) fail(`tileset "${ts.name}" size mismatch with image`);
  }

  const layerNames = map.layers.map((l) => l.name);
  for (const name of REQUIRED_TILE_LAYERS) if (!layerNames.includes(name)) fail(`missing tile layer "${name}"`);
  for (const l of map.layers.filter((l) => l.type === 'tilelayer')) {
    if (l.compression) fail(`layer "${l.name}" is compressed (${l.compression}) — Phaser skips compressed layers`);
    if (!Array.isArray(l.data) || l.data.length !== map.width * map.height)
      fail(`layer "${l.name}" data must be an array of ${map.width * map.height}`);
  }

  const objLayer = map.layers.find((l) => l.type === 'objectgroup' && l.name === 'Objects');
  if (!objLayer) {
    fail('missing object layer "Objects"');
    continue;
  }
  const objects = objLayer.objects;
  for (const o of objects) if (o.template) fail(`object ${o.id} uses a template — detach templates when exporting`);
  const prop = (o, name) => o.properties?.find((p) => p.name === name)?.value;

  if (!objects.some((o) => o.type === 'Spawn')) fail('no Spawn object');

  const zoneIds = objects.filter((o) => o.type === 'Interact').map((o) => prop(o, 'contentId'));
  for (const id of zoneIds) if (!interactions[id]) fail(`Interact contentId "${id}" is not defined in src/content/resume.ko.ts`);
  for (const id of Object.keys(interactions)) if (!zoneIds.includes(id)) fail(`interaction "${id}" has no Interact object on the map`);

  const placeIds = objects.filter((o) => o.type === 'Place').map((o) => prop(o, 'placeId'));
  for (const p of places) if (!placeIds.includes(p.id)) fail(`place "${p.id}" has no Place object on the map`);
  for (const id of placeIds) if (!places.some((p) => p.id === id)) fail(`Place "${id}" is not defined in content`);

  // each place should be reachable through at least one interaction
  for (const p of places) if (!Object.values(interactions).some((it) => it.place === p.id)) fail(`place "${p.id}" has no interactions`);
}

if (errors.length) {
  console.error(`✗ map validation failed:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ ${maps.length} map(s) valid`);
