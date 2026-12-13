// Generates public/assets/maps/village.tmj from tools/map/village.layout.mjs and the LPC tilesets
// downloaded by tools/fetch-assets.mjs. The output is a normal Tiled map: open it in Tiled to edit.
// Usage: node tools/map/build-village.mjs [--preview]
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { parseTsx } from './lib/tsx.mjs';
import { autotile, rectSampler } from './lib/wang.mjs';
import { TmjBuilder, imageTileset, tilesetFromTsx } from './lib/tmj.mjs';
import { createRng } from './lib/rng.mjs';
import layout from './village.layout.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const DL = join(ROOT, 'tools/.cache/dl');
const OUT_MAP = join(ROOT, 'public/assets/maps/village.tmj');
const OUT_TILESETS = join(ROOT, 'public/assets/tilesets');
const T = 32;

const { width: W, height: H } = layout;
const rng = createRng(layout.seed);

// ---------------------------------------------------------------- tilesets
const terrainTsx = parseTsx(join(DL, 'exterior/lpc-tileset-terrain-summer.tsx'));
const buildingsTsx = parseTsx(join(DL, 'exterior/lpc-tileset-buildings.tsx'));

mkdirSync(OUT_TILESETS, { recursive: true });
const copies = [
  ['exterior/lpc-tileset-terrain-summer.png', 'terrain-summer.png'],
  ['exterior/lpc-tileset-buildings.png', 'buildings.png'],
  ['eliza/doorframe-a.png', 'doorframe-a.png'],
  ['eliza/door-15-panel-a.png', 'door-15-panel-a.png'],
  ['eliza/sign-backgrounds-a.png', 'sign-backgrounds-a.png'],
  ['streets/terrains/sidewalk_terrain.png', 'street-sidewalk.png'],
  ['streets/terrains/rain_gutter_terrain.png', 'street-gutter.png'],
  ['streets/terrains/traffic_markings.png', 'street-markings.png'],
  ['streets/terrains/base_road_tile.png', 'street-road.png'],
];
for (const [from, to] of copies) copyFileSync(join(DL, from), join(OUT_TILESETS, to));
// Collision tileset: one translucent red tile (only visible in Tiled / debug views).
await sharp({ create: { width: T, height: T, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 0.4 } } })
  .png()
  .toFile(join(OUT_TILESETS, 'collision.png'));

const map = new TmjBuilder({ width: W, height: H, properties: { generator: 'tools/map/build-village.mjs' } });
const img = (file) => `../tilesets/${file}`;
const terrainBody = tilesetFromTsx(terrainTsx, { name: 'terrain-summer', image: img('terrain-summer.png') });
// The source tileset ships campfire frames without an animation; add one (Phaser 4 plays Tiled animations).
const CAMPFIRE = 3820;
terrainBody.tiles = terrainBody.tiles.filter((t) => t.id !== CAMPFIRE);
terrainBody.tiles.push({ id: CAMPFIRE, type: 'fire', animation: [3820, 3821, 3822, 3823].map((tileid) => ({ tileid, duration: 140 })) });
terrainBody.tiles.sort((a, b) => a.id - b.id);
const G = {
  terrain: map.addTileset(terrainBody),
  buildings: map.addTileset(tilesetFromTsx(buildingsTsx, { name: 'buildings', image: img('buildings.png') })),
  doorframe: map.addTileset(imageTileset({ name: 'doorframe-a', image: img('doorframe-a.png'), imagewidth: 384, imageheight: 192 })),
  door: map.addTileset(imageTileset({ name: 'door-15-panel-a', image: img('door-15-panel-a.png'), imagewidth: 896, imageheight: 1024 })),
  sign: map.addTileset(imageTileset({ name: 'sign-backgrounds-a', image: img('sign-backgrounds-a.png'), imagewidth: 64, imageheight: 64 })),
  sidewalk: map.addTileset(imageTileset({ name: 'street-sidewalk', image: img('street-sidewalk.png'), imagewidth: 320, imageheight: 224 })),
  gutter: map.addTileset(imageTileset({ name: 'street-gutter', image: img('street-gutter.png'), imagewidth: 320, imageheight: 224 })),
  markings: map.addTileset(imageTileset({ name: 'street-markings', image: img('street-markings.png'), imagewidth: 320, imageheight: 224 })),
  road: map.addTileset(imageTileset({ name: 'street-road', image: img('street-road.png'), imagewidth: T, imageheight: T })),
  collision: map.addTileset(
    imageTileset({
      name: 'collision',
      image: img('collision.png'),
      imagewidth: T,
      imageheight: T,
      tiles: [{ id: 0, properties: [{ name: 'collides', type: 'bool', value: true }] }],
    }),
  ),
};

// ---------------------------------------------------------------- layers (bottom → top)
const L = {
  ground: map.addTileLayer('Ground'),
  road: map.addTileLayer('Road'),
  roadMarkings: map.addTileLayer('RoadMarkings'),
  decor: map.addTileLayer('Decor'),
  buildings: map.addTileLayer('Buildings'),
  detail: map.addTileLayer('BuildingDetail'),
  detail2: map.addTileLayer('BuildingDetail2'),
  above: map.addTileLayer('Above', { properties: { depth: 'above' } }),
  collision: map.addTileLayer('Collision', { visible: false }),
};
const objects = map.addObjectLayer('Objects');

// occupancy: 0 free, 1 terrain feature (road/water), 2 structure
const occ = new Uint8Array(W * H);
const blocked = new Uint8Array(W * H);
const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const mark = (x, y, v = 2) => inMap(x, y) && (occ[idx(x, y)] = Math.max(occ[idx(x, y)], v));
const block = (x, y) => inMap(x, y) && (blocked[idx(x, y)] = 1);
const isFree = (x, y) => inMap(x, y) && occ[idx(x, y)] === 0;
const inRect = (x, y, r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

// ---------------------------------------------------------------- terrain
const TERRAIN = { grass: 1, dirt: 3, water: 6 }; // Summer Terrain colour indexes
const PRIORITY = { 1: 1, 3: 2, 6: 3 };
const cells = new Uint8Array(W * H).fill(TERRAIN.grass);
for (const r of layout.terrain) {
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      if (!inMap(x, y)) continue;
      cells[idx(x, y)] = TERRAIN[r.terrain];
      if (r.terrain !== 'grass') mark(x, y, 1);
      if (r.terrain === 'water') block(x, y);
    }
}
// Vertex colours: highest-priority terrain among the (up to) four cells sharing the vertex.
const VW = W + 1;
const vert = new Uint8Array(VW * (H + 1));
for (let vy = 0; vy <= H; vy++)
  for (let vx = 0; vx <= W; vx++) {
    let best = TERRAIN.grass;
    for (const [dx, dy] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ]) {
      const cx = Math.min(W - 1, Math.max(0, vx + dx)),
        cy = Math.min(H - 1, Math.max(0, vy + dy));
      const c = cells[idx(cx, cy)];
      if (PRIORITY[c] > PRIORITY[best]) best = c;
    }
    vert[vy * VW + vx] = best;
  }
// The tileset has no diagonal or three-colour transitions: promote such cells to their top colour.
for (let pass = 0, changed = true; changed && pass < 20; pass++) {
  changed = false;
  for (let cy = 0; cy < H; cy++)
    for (let cx = 0; cx < W; cx++) {
      const ids = [cy * VW + cx, cy * VW + cx + 1, (cy + 1) * VW + cx + 1, (cy + 1) * VW + cx];
      const c = ids.map((i) => vert[i]);
      const distinct = new Set(c);
      const diagonal = distinct.size === 2 && c[0] === c[2] && c[1] === c[3];
      if (distinct.size > 2 || diagonal) {
        const top = c.reduce((a, b) => (PRIORITY[b] > PRIORITY[a] ? b : a));
        ids.forEach((i) => (vert[i] = top));
        changed = true;
      }
    }
}
const terrainSet = terrainTsx.wangsets.find((w) => w.name === 'Summer Terrain');
const ground = autotile({
  wangset: terrainSet,
  width: W,
  height: H,
  random: rng.next,
  sample: (sx, sy) => vert[(sy / 2) * VW + sx / 2],
});
if (ground.misses.length)
  throw new Error(`terrain: ${ground.misses.length} cells without a matching tile, e.g. ${JSON.stringify(ground.misses[0])}`);
ground.tiles.forEach((id, i) => L.ground.set(i % W, Math.floor(i / W), G.terrain + id));
// Water cells whose vertices all are water are fully impassable; edge cells stay walkable.

// ---------------------------------------------------------------- south road (LPC Modern Streets, CC0)
// rows: sidewalk edge, sidewalk, gutter, 2 × lane rows, center line, lane rows, gutter, sidewalk, sidewalk edge
const R = layout.road.y;
const ROAD_ROWS = { top: R, bottom: R + 9 };
const inRoadBand = (y0, y1) => y1 >= ROAD_ROWS.top && y0 <= ROAD_ROWS.bottom;
const LANES = [
  { dir: 'west', y: R + 2, h: 3 },
  { dir: 'east', y: R + 5, h: 3 },
];
for (let x = 0; x < W; x++) {
  const alt = x % 2;
  L.road.set(x, R, G.sidewalk + 31 + alt); // sidewalk top edge
  L.road.set(x, R + 1, G.sidewalk + 41 + alt);
  L.road.set(x, R + 2, G.gutter + 64 + (x % 4)); // curb gutter
  for (let y = R + 3; y <= R + 6; y++) L.road.set(x, y, G.road);
  L.road.set(x, R + 7, G.gutter + 54 + (x % 4));
  L.road.set(x, R + 8, G.sidewalk + 51 + alt);
  L.road.set(x, R + 9, G.sidewalk + 61 + alt); // sidewalk bottom edge
  if (x % 4 < 2) L.roadMarkings.set(x, R + 4, G.markings + 6 + (x % 4)); // dashed centre line
  for (let y = R; y <= R + 9; y++) mark(x, y, 1);
  for (let y = R + 2; y <= R + 9; y++) block(x, y); // the road itself is off-limits; north sidewalk is walkable
}

// ---------------------------------------------------------------- stamps
/** Place a stamp of terrain tile ids. rows: arrays of ids (-1 = skip); layerOf(row, col) picks the layer. */
function stamp(x, y, rows, { gid = G.terrain, layerOf = () => L.decor, solid = [] } = {}) {
  rows.forEach((row, r) =>
    row.forEach((id, c) => {
      if (id < 0) return;
      layerOf(r, c).set(x + c, y + r, gid + id);
      mark(x + c, y + r);
    }),
  );
  for (const [c, r] of solid) block(x + c, y + r);
}
const fits = (x, y, w, h, margin = 0) => {
  for (let yy = y - margin; yy < y + h + margin; yy++)
    for (let xx = x - margin; xx < x + w + margin; xx++) {
      if (!isFree(xx, yy)) return false;
    }
  return true;
};

const PINE = [
  [1689, 1690, 1691],
  [1753, 1754, 1755],
  [1817, 1818, 1819],
];
const ROUND_TREE = [
  [1494, 1495, 1496],
  [1558, 1559, 1560],
  [1622, 1623, 1624],
  [-1, 1750, -1],
];
const BUSH = [
  [1369, 1370, 1371],
  [1433, 1434, 1435],
];
const pine = (x, y) => stamp(x, y, PINE, { layerOf: (r) => (r < 2 ? L.above : L.decor), solid: [[1, 2]] });
const roundTree = (x, y) => stamp(x, y, ROUND_TREE, { layerOf: (r) => (r < 3 ? L.above : L.decor), solid: [[1, 3]] });
const bush = (x, y) =>
  stamp(x, y, BUSH, {
    layerOf: (r) => (r < 1 ? L.above : L.decor),
    solid: [
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  });

// ---------------------------------------------------------------- buildings
const WINDOWS = {
  'lattice-dark': [1316, 1380],
  'lattice-white': [1317, 1381],
  'lattice-yellow': [1318, 1382],
  arched: [1444, 1508],
};
const doors = new Map();
for (const b of layout.buildings) {
  const roofSet = buildingsTsx.wangsets.find((w) => w.name === b.roof.set);
  const color = roofSet.colors.find((c) => c.name === b.roof.color).index;
  const roof = autotile({
    wangset: roofSet,
    width: W,
    height: H,
    random: rng.next,
    sample: rectSampler([{ x0: 2 * b.x + 1, x1: 2 * (b.x + b.w - 1) + 1, y0: 2 * b.y + 1, y1: 2 * (b.y + b.roofH - 1) + 1, color }]),
  });
  if (roof.misses.length) throw new Error(`roof ${b.id}: ${roof.misses.length} unmatched cells`);
  roof.tiles.forEach((id, i) => id >= 0 && L.above.set(i % W, Math.floor(i / W), G.buildings + id));

  const facadeY = b.y + b.roofH;
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < b.w; c++) {
      const col = c === 0 ? 0 : c === b.w - 1 ? 4 : 1 + ((c - 1) % 3);
      L.buildings.set(b.x + c, facadeY + r, G.buildings + (b.siding.row + r) * 64 + b.siding.col + col);
    }
  // Everything but the top roof row is solid, so the player can tuck behind a building.
  for (let y = b.y; y < facadeY + 3; y++)
    for (let x = b.x; x < b.x + b.w; x++) {
      mark(x, y);
      if (y > b.y) block(x, y);
    }
  for (let x = b.x - 1; x <= b.x + b.w; x++) mark(x, facadeY + 3); // keep the strip in front clear

  const doorX = b.x + b.door,
    doorY = facadeY + 1;
  L.detail.set(doorX, doorY, G.door + 35);
  L.detail.set(doorX, doorY + 1, G.door + 63);
  [
    [0, 1, 2],
    [12, 13, 14],
  ].forEach((row, r) => row.forEach((id, c) => L.detail2.set(doorX - 1 + c, doorY + r, G.doorframe + id)));
  doors.set(b.id, { x: doorX, y: doorY + 2 });

  const win = WINDOWS[b.window];
  const slots = [];
  for (let c = 1; c < b.w - 1; c++) if (Math.abs(b.x + c - doorX) >= 2 && (c % 2 === 1 || b.w <= 5)) slots.push(c);
  for (const c of slots)
    win.forEach((id, r) =>
      L.detail.set(
        b.x + c,
        facadeY + r + (win.length === 2 ? 1 : 0) - (b.window === 'arched' ? 1 : 0) + (b.window === 'arched' ? 1 : 0),
        G.buildings + id,
      ),
    );
}

// ---------------------------------------------------------------- props
const zones = [];
/** zone = where the player stands to interact; hit = the drawn object (click/tap target). */
const zone = (contentId, kind, x, y, w, hit) => zones.push({ contentId, kind, x, y, w, hit });

for (const it of layout.interactables) {
  if (it.kind === 'door') {
    const d = doors.get(it.building);
    if (!d) throw new Error(`unknown building ${it.building}`);
    zone(it.contentId, 'door', d.x, d.y, 1, { x: d.x, y: d.y - 2, w: 1, h: 2 });
  } else if (it.kind === 'sign') {
    // signpost: plaque on a short pole
    L.decor.set(it.x, it.y, G.sign + 0);
    L.decor.set(it.x, it.y + 1, G.terrain + 1247);
    mark(it.x, it.y);
    mark(it.x, it.y + 1);
    block(it.x, it.y + 1);
    zone(it.contentId, 'sign', it.x, it.y + 2, 1, { x: it.x, y: it.y, w: 1, h: 2 });
  } else if (it.kind === 'bench') {
    stamp(
      it.x,
      it.y,
      [
        [3403, 3404],
        [3467, 3468],
      ],
      {
        solid: [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ],
      },
    );
    zone(it.contentId, 'bench', it.x, it.face === 'north' ? it.y - 1 : it.y + 2, 2, { x: it.x, y: it.y, w: 2, h: 2 });
  }
}
for (const p of layout.lamps) {
  L.above.set(p.x, p.y - 2, G.terrain + 3951);
  L.above.set(p.x, p.y - 1, G.terrain + 4015);
  L.decor.set(p.x, p.y, G.terrain + 4079);
  mark(p.x, p.y);
  block(p.x, p.y);
}
for (const p of layout.planters)
  stamp(p.x, p.y, [[3699, 3700]], {
    solid: [
      [0, 0],
      [1, 0],
    ],
  });
if (layout.campfire) stamp(layout.campfire.x, layout.campfire.y, [[CAMPFIRE]], { solid: [[0, 0]] });
for (const r of layout.rocks ?? []) stamp(r.x, r.y, [[1181], [1245]].slice(0, 1), { solid: [[0, 0]] });

// ---------------------------------------------------------------- forest + trees
const m = layout.forestMargin;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (x < m || y < m || x >= W - m || y >= H - m) block(x, y);
  }
// staggered pines along the border (drawn from the top so canopies overlap naturally); the road cuts through
for (let y = -1; y < H; y += 2) {
  const offset = (Math.floor(y / 2) % 2) * 2;
  for (let x = -1 + offset; x < W; x += 3) {
    const nearEdge = x < m || y < m || x + 2 >= W - m || y + 2 >= H - m;
    if (nearEdge && x + 2 >= 0 && y + 2 >= 0 && !inRoadBand(y, y + 2)) pine(x, y);
  }
}
const clear = (x, y, w, h) =>
  layout.keepClear.some((r) =>
    [
      [x, y],
      [x + w - 1, y + h - 1],
    ].some(([px, py]) => inRect(px, py, r)),
  );
for (let i = 0; i < 400; i++) {
  const x = rng.int(m, W - m - 3),
    y = rng.int(m, ROAD_ROWS.top - 5);
  if (clear(x, y, 3, 4)) continue;
  const kind = rng.next();
  if (kind < 0.55 && fits(x, y, 3, 4, 1)) roundTree(x, y);
  else if (kind < 0.8 && fits(x, y, 3, 3, 1)) pine(x, y);
  else if (fits(x, y, 3, 2, 1)) bush(x, y);
}
// small decoration on free grass
const FLOWERS = [645, 646, 647, 648, 650, 651, 709, 710, 711, 714];
const TUFTS = [654, 655, 718, 719, 640, 641, 704, 705];
for (let y = m; y < ROAD_ROWS.top; y++)
  for (let x = m; x < W - m; x++) {
    if (!isFree(x, y) || cells[idx(x, y)] !== TERRAIN.grass) continue;
    const roll = rng.next();
    if (roll < 0.035) L.decor.set(x, y, G.terrain + rng.pick(FLOWERS));
    else if (roll < 0.09) L.decor.set(x, y, G.terrain + rng.pick(TUFTS));
  }

// ---------------------------------------------------------------- collision + objects
for (let i = 0; i < W * H; i++) if (blocked[i]) L.collision.set(i % W, Math.floor(i / W), G.collision);

objects.add({ name: 'start', type: 'Spawn', x: layout.spawn.x * T, y: layout.spawn.y * T, point: true });
for (const z of zones) {
  objects.add({
    name: z.contentId,
    type: 'Interact',
    x: z.x * T,
    y: z.y * T,
    width: z.w * T,
    height: T,
    properties: { contentId: z.contentId, kind: z.kind, hitX: z.hit.x * T, hitY: z.hit.y * T, hitW: z.hit.w * T, hitH: z.hit.h * T },
  });
}
for (const p of layout.places) {
  objects.add({
    name: p.id,
    type: 'Place',
    x: p.area.x * T,
    y: p.area.y * T,
    width: p.area.w * T,
    height: p.area.h * T,
    properties: { placeId: p.id, labelX: p.label.x * T, labelY: p.label.y * T },
  });
}
for (const lane of LANES) {
  objects.add({ name: lane.dir, type: 'CarLane', x: 0, y: lane.y * T, width: W * T, height: lane.h * T, properties: { dir: lane.dir } });
}
for (const n of layout.npcs) {
  objects.add({ name: n.id, type: 'NpcSpawn', x: n.x * T, y: n.y * T, point: true, properties: { npc: n.id, radius: n.radius } });
}
for (const a of layout.animals) {
  objects.add({
    name: a.kind,
    type: 'AnimalArea',
    x: a.area.x * T,
    y: a.area.y * T,
    width: a.area.w * T,
    height: a.area.h * T,
    properties: { kind: a.kind, count: a.count },
  });
}

mkdirSync(dirname(OUT_MAP), { recursive: true });
writeFileSync(OUT_MAP, JSON.stringify(map.toJSON()));
console.log(`map → ${OUT_MAP} (${W}×${H}, ${zones.length} interactables, ${layout.places.length} places)`);

if (process.argv.includes('--preview')) {
  execFileSync('node', [join(ROOT, 'tools/map/render-preview.mjs')], { stdio: 'inherit' });
}
