// Generic Tiled Wang-set autotiler.
//
// Regions are described on a half-tile "sample grid" of size (2w+1) x (2h+1):
// even/even samples are tile corners, odd samples are edge midpoints / tile centres.
// Corner sets read only corner samples, edge sets only edge midpoints, mixed sets read both —
// which matches how Tiled stores wangids (top, topRight, right, bottomRight, bottom, bottomLeft, left, topLeft).

/** Build lookup: wangid string -> list of tile ids. */
export function indexWangset(wangset) {
  const index = new Map();
  for (const t of wangset.wangtiles) {
    const list = index.get(t.wangid) ?? [];
    list.push(t.tileid);
    index.set(t.wangid, list);
  }
  return index;
}

/** Wangid (8 values, Tiled order) for cell (cx, cy) given a sampler over the half-tile grid. */
export function wangIdAt(sample, cx, cy, type) {
  const x = cx * 2,
    y = cy * 2;
  const corner = type !== 'edge';
  const edge = type !== 'corner';
  return [
    edge ? sample(x + 1, y) : 0, // top
    corner ? sample(x + 2, y) : 0, // topRight
    edge ? sample(x + 2, y + 1) : 0, // right
    corner ? sample(x + 2, y + 2) : 0, // bottomRight
    edge ? sample(x + 1, y + 2) : 0, // bottom
    corner ? sample(x, y + 2) : 0, // bottomLeft
    edge ? sample(x, y + 1) : 0, // left
    corner ? sample(x, y) : 0, // topLeft
  ];
}

/**
 * Autotile a rectangular area.
 * @param {object} opts
 * @param {object} opts.wangset parsed wang set (from tsx.mjs)
 * @param {number} opts.width cells
 * @param {number} opts.height cells
 * @param {(sx:number, sy:number)=>number} opts.sample colour at a half-tile sample point (0 = none)
 * @param {() => number} [opts.random] RNG in [0,1) used to pick among variants
 * @returns {{ tiles: Int32Array, misses: {cx:number, cy:number, wangid:string}[] }}
 *   tiles holds LOCAL tile ids (-1 = nothing to draw)
 */
export function autotile({ wangset, width, height, sample, random = Math.random }) {
  const index = indexWangset(wangset);
  const tiles = new Int32Array(width * height).fill(-1);
  const misses = [];
  for (let cy = 0; cy < height; cy++) {
    for (let cx = 0; cx < width; cx++) {
      const id = wangIdAt(sample, cx, cy, wangset.type);
      if (id.every((v) => v === 0)) continue;
      const key = id.join(',');
      const candidates = index.get(key);
      if (!candidates) {
        misses.push({ cx, cy, wangid: key });
        continue;
      }
      tiles[cy * width + cx] = candidates[Math.floor(random() * candidates.length)];
    }
  }
  return { tiles, misses };
}

/** Sampler for a list of rectangles given in half-tile sample coordinates (inclusive bounds). */
export function rectSampler(rects) {
  return (sx, sy) => {
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      if (sx >= r.x0 && sx <= r.x1 && sy >= r.y0 && sy <= r.y1) return r.color;
    }
    return 0;
  };
}
