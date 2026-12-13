// Helpers for Tiled object data as Phaser exposes it (raw Tiled JSON shapes). Pure — unit tested.

export interface TiledProperty {
  name: string;
  type?: string;
  value: unknown;
}

export interface TiledObjectLike {
  name?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: TiledProperty[] | Record<string, unknown>;
}

/** Tiled property array → plain object. List properties (Tiled 1.12+) are unwrapped. */
export function props(obj: TiledObjectLike): Record<string, unknown> {
  const p = obj.properties;
  if (!p) return {};
  if (!Array.isArray(p)) return { ...p };
  return Object.fromEntries(
    p.map((prop) => [
      prop.name,
      prop.type === 'list' && Array.isArray(prop.value) ? prop.value.map((i: { value: unknown }) => i.value) : prop.value,
    ]),
  );
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InteractZone extends Rect {
  contentId: string;
  kind: string;
  /** Where the interactable object itself is drawn (click/tap target). */
  hit: Rect;
}

export interface PlaceArea extends Rect {
  id: string;
  label: { x: number; y: number };
}

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export function readInteractZones(objects: TiledObjectLike[]): InteractZone[] {
  return objects
    .filter((o) => o.type === 'Interact')
    .map((o) => {
      const p = props(o);
      const zone: Rect = { x: num(o.x), y: num(o.y), w: num(o.width), h: num(o.height) };
      return {
        ...zone,
        contentId: String(p.contentId ?? o.name ?? ''),
        kind: String(p.kind ?? ''),
        hit: 'hitW' in p ? { x: num(p.hitX), y: num(p.hitY), w: num(p.hitW), h: num(p.hitH) } : zone,
      };
    });
}

export function readPlaces(objects: TiledObjectLike[]): PlaceArea[] {
  return objects
    .filter((o) => o.type === 'Place')
    .map((o) => {
      const p = props(o);
      return {
        id: String(p.placeId ?? o.name ?? ''),
        x: num(o.x),
        y: num(o.y),
        w: num(o.width),
        h: num(o.height),
        label: { x: num(p.labelX), y: num(p.labelY) },
      };
    });
}

export const contains = (r: Rect, x: number, y: number, pad = 0): boolean =>
  x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

/** Zone the point is in (nearest centre wins when zones overlap). */
export function zoneAt<T extends Rect>(zones: T[], x: number, y: number, pad = 4): T | undefined {
  let best: T | undefined;
  let bestD = Infinity;
  for (const z of zones) {
    if (!contains(z, x, y, pad)) continue;
    const d = (z.x + z.w / 2 - x) ** 2 + (z.y + z.h / 2 - y) ** 2;
    if (d < bestD) {
      best = z;
      bestD = d;
    }
  }
  return best;
}

export interface NpcSpawn {
  npc: string;
  x: number;
  y: number;
  radius: number;
}

export function readNpcSpawns(objects: TiledObjectLike[]): NpcSpawn[] {
  return objects
    .filter((o) => o.type === 'NpcSpawn')
    .map((o) => {
      const p = props(o);
      return { npc: String(p.npc ?? o.name ?? ''), x: num(o.x), y: num(o.y), radius: num(p.radius, 4) };
    });
}

export interface AnimalArea extends Rect {
  kind: string;
  count: number;
}

export function readAnimalAreas(objects: TiledObjectLike[]): AnimalArea[] {
  return objects
    .filter((o) => o.type === 'AnimalArea')
    .map((o) => {
      const p = props(o);
      return { kind: String(p.kind ?? o.name ?? ''), count: num(p.count, 1), x: num(o.x), y: num(o.y), w: num(o.width), h: num(o.height) };
    });
}

export interface CarLane extends Rect {
  dir: 'west' | 'east';
}

export function readCarLanes(objects: TiledObjectLike[]): CarLane[] {
  return objects
    .filter((o) => o.type === 'CarLane')
    .map((o) => ({ dir: props(o).dir === 'east' ? 'east' : 'west', x: num(o.x), y: num(o.y), w: num(o.width), h: num(o.height) }));
}
