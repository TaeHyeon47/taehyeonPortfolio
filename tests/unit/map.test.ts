// Guards the generated map: every interaction and fast-travel target must be reachable on foot from the spawn point.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { interactions, places, villagers } from '../../src/content/resume.ko.ts';
import { TILE } from '../../src/game/config.ts';
import { readAnimalAreas, readCarLanes, readInteractZones, readNpcSpawns, readPlaces, type TiledObjectLike } from '../../src/game/tiled.ts';

interface Layer {
  name: string;
  type: string;
  data?: number[];
  objects?: TiledObjectLike[];
}
const map = JSON.parse(readFileSync(new URL('../../public/assets/maps/village.tmj', import.meta.url), 'utf8')) as {
  width: number;
  height: number;
  layers: Layer[];
};
const collision = map.layers.find((l) => l.name === 'Collision')!.data!;
const objects = map.layers.find((l) => l.type === 'objectgroup')!.objects!;
const blocked = (tx: number, ty: number) => tx < 0 || ty < 0 || tx >= map.width || ty >= map.height || collision[ty * map.width + tx] !== 0;

const spawn = objects.find((o) => o.type === 'Spawn')!;
const start = { tx: Math.floor(spawn.x! / TILE), ty: Math.floor(spawn.y! / TILE) };

// 4-neighbour flood fill from the spawn tile
const reachable = new Set<string>();
const queue = [start];
reachable.add(`${start.tx},${start.ty}`);
while (queue.length) {
  const { tx, ty } = queue.shift()!;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const n = { tx: tx + dx, ty: ty + dy };
    const key = `${n.tx},${n.ty}`;
    if (!blocked(n.tx, n.ty) && !reachable.has(key)) {
      reachable.add(key);
      queue.push(n);
    }
  }
}
const canReach = (px: number, py: number) => reachable.has(`${Math.floor(px / TILE)},${Math.floor(py / TILE)}`);

describe('village.tmj', () => {
  it('spawn is on a walkable tile', () => {
    expect(blocked(start.tx, start.ty)).toBe(false);
  });

  it('the walkable area is a large connected region', () => {
    expect(reachable.size).toBeGreaterThan(600);
  });

  const zones = readInteractZones(objects);
  it.each(zones.map((z) => [z.contentId, z] as const))('interaction "%s" can be reached on foot', (_id, z) => {
    expect(interactions[z.contentId]).toBeDefined();
    expect(canReach(z.x + z.w / 2, z.y + z.h / 2)).toBe(true);
  });

  it('every place has a Place object (labels) and its menu target spot is on the map', () => {
    const placeAreas = readPlaces(objects);
    for (const p of places) {
      expect(
        placeAreas.some((a) => a.id === p.id),
        p.id,
      ).toBe(true);
      const main = zones.find((z) => z.contentId === p.main);
      expect(main, `${p.id} → ${p.main}`).toBeDefined();
      expect(canReach(main!.x + main!.w / 2, main!.y + main!.h / 2)).toBe(true);
    }
  });

  it('villagers spawn on reachable tiles', () => {
    for (const n of readNpcSpawns(objects)) {
      expect(
        villagers.some((v) => v.id === n.npc),
        n.npc,
      ).toBe(true);
      expect(canReach(n.x, n.y), n.npc).toBe(true);
    }
  });

  it('every animal area contains walkable ground', () => {
    for (const a of readAnimalAreas(objects)) {
      let walkable = 0;
      for (let y = a.y; y < a.y + a.h; y += TILE) for (let x = a.x; x < a.x + a.w; x += TILE) if (canReach(x, y)) walkable++;
      expect(walkable, a.kind).toBeGreaterThan(a.count * 4);
    }
  });

  it('car lanes are off-limits to the player but the sidewalk next to them is walkable', () => {
    const lanes = readCarLanes(objects);
    expect(lanes.map((l) => l.dir).sort()).toEqual(['east', 'west']);
    for (const l of lanes) for (let x = 0; x < map.width; x += 7) expect(blocked(x, Math.floor((l.y + 1) / TILE))).toBe(true);
    const sidewalkRow = Math.floor(Math.min(...lanes.map((l) => l.y)) / TILE) - 1;
    expect(canReach(30 * TILE, sidewalkRow * TILE)).toBe(true);
  });
});
