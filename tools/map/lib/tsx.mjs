// Minimal parser for Tiled .tsx tilesets (the regular subset written by Tiled 1.10+).
// Extracts what the map generator needs: image info, per-tile type/properties/animation/
// collision shapes, and Wang sets.
import { readFileSync } from 'node:fs';

const attrs = (tag) => {
  const out = {};
  for (const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
};

/** Wang corner order used throughout the tools: [topLeft, topRight, bottomRight, bottomLeft]. */
export const cornersFromWangId = (wangid) => {
  const v = wangid.split(',').map(Number);
  // Tiled wangid order: top, topRight, right, bottomRight, bottom, bottomLeft, left, topLeft
  return [v[7], v[1], v[3], v[5]];
};

export const edgesFromWangId = (wangid) => {
  const v = wangid.split(',').map(Number);
  return [v[0], v[2], v[4], v[6]]; // top, right, bottom, left
};

export function parseTsx(path) {
  const xml = readFileSync(path, 'utf8');
  const root = attrs(xml.match(/<tileset\b[^>]*>/)[0]);
  const image = attrs(xml.match(/<image\b[^>]*>/)[0]);

  const tiles = new Map();
  // Self-closing <tile .../> or <tile ...> ... </tile>
  for (const m of xml.matchAll(/<tile\b([^>]*?)(\/>|>([\s\S]*?)<\/tile>)/g)) {
    const a = attrs(m[1]);
    const body = m[3] ?? '';
    const tile = { id: Number(a.id), type: a.type ?? a.class ?? '' };
    const props = {};
    for (const p of body.matchAll(/<property\b[^>]*>/g)) {
      const pa = attrs(p[0]);
      props[pa.name] = pa.type === 'bool' ? pa.value === 'true' : pa.type === 'int' || pa.type === 'float' ? Number(pa.value) : pa.value;
    }
    if (Object.keys(props).length) tile.properties = props;
    const frames = [...body.matchAll(/<frame\b[^>]*>/g)].map((f) => {
      const fa = attrs(f[0]);
      return { tileid: Number(fa.tileid), duration: Number(fa.duration) };
    });
    if (frames.length) tile.animation = frames;
    const shapes = [...body.matchAll(/<object\b([^>]*?)(\/>|>([\s\S]*?)<\/object>)/g)].map((o) => {
      const oa = attrs(o[1]);
      const poly = o[3]?.match(/<polygon points="([^"]*)"/);
      return {
        x: Number(oa.x ?? 0),
        y: Number(oa.y ?? 0),
        width: Number(oa.width ?? 0),
        height: Number(oa.height ?? 0),
        polygon: poly ? poly[1].split(' ').map((pt) => pt.split(',').map(Number)) : undefined,
      };
    });
    if (shapes.length) tile.collision = shapes;
    tiles.set(tile.id, tile);
  }

  const wangsets = [...xml.matchAll(/<wangset\b([^>]*)>([\s\S]*?)<\/wangset>/g)].map((w) => {
    const a = attrs(w[1]);
    const colors = [...w[2].matchAll(/<wangcolor\b[^>]*>/g)].map((c) => attrs(c[0]));
    const wangtiles = [...w[2].matchAll(/<wangtile\b[^>]*>/g)].map((t) => {
      const ta = attrs(t[0]);
      return { tileid: Number(ta.tileid), wangid: ta.wangid };
    });
    return {
      name: a.name,
      type: a.type,
      tile: Number(a.tile),
      colors: colors.map((c, i) => ({
        index: i + 1,
        name: c.name,
        cls: c.class ?? '',
        color: c.color,
        tile: Number(c.tile),
        probability: Number(c.probability ?? 1),
      })),
      wangtiles,
    };
  });

  return {
    name: root.name,
    tilewidth: Number(root.tilewidth),
    tileheight: Number(root.tileheight),
    tilecount: Number(root.tilecount),
    columns: Number(root.columns),
    image: { source: image.source, width: Number(image.width), height: Number(image.height) },
    tiles,
    wangsets,
  };
}
