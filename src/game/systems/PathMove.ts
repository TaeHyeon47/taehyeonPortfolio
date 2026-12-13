import * as EasyStar from 'easystarjs';
import { TILE } from '../config.ts';

/** Tap/click-to-move pathfinding over the Collision layer (1 = blocked). */
export class PathFinder {
  private easystar = new EasyStar.js();
  private readonly grid: number[][];

  constructor(grid: number[][]) {
    this.grid = grid;
    this.easystar.setGrid(grid);
    this.easystar.setAcceptableTiles([0]);
    this.easystar.enableDiagonals();
    this.easystar.disableCornerCutting();
    this.easystar.enableSync();
  }

  walkable(tx: number, ty: number): boolean {
    return this.grid[ty]?.[tx] === 0;
  }

  /** Nearest walkable tile to (tx, ty) within `radius`, preferring tiles below (in front of) objects. */
  nearestWalkable(tx: number, ty: number, radius = 3): { tx: number; ty: number } | undefined {
    if (this.walkable(tx, ty)) return { tx, ty };
    let best: { tx: number; ty: number } | undefined;
    let bestD = Infinity;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (!this.walkable(tx + dx, ty + dy)) continue;
        const d = dx * dx + dy * dy + (dy < 0 ? 0.5 : 0);
        if (d < bestD) {
          bestD = d;
          best = { tx: tx + dx, ty: ty + dy };
        }
      }
    }
    return best;
  }

  /** Random walkable tile within `radius` tiles of (tx, ty). */
  randomWalkableNear(tx: number, ty: number, radius: number): { tx: number; ty: number } | undefined {
    for (let i = 0; i < 12; i++) {
      const x = tx + Math.round((Math.random() * 2 - 1) * radius);
      const y = ty + Math.round((Math.random() * 2 - 1) * radius);
      if (this.walkable(x, y)) return { tx: x, ty: y };
    }
    return undefined;
  }

  /** Random walkable tile inside a pixel rectangle. */
  randomWalkableIn(area: { x: number; y: number; w: number; h: number }): { tx: number; ty: number } | undefined {
    const x0 = Math.floor(area.x / TILE);
    const y0 = Math.floor(area.y / TILE);
    const w = Math.max(1, Math.floor(area.w / TILE));
    const h = Math.max(1, Math.floor(area.h / TILE));
    for (let i = 0; i < 20; i++) {
      const x = x0 + Math.floor(Math.random() * w);
      const y = y0 + Math.floor(Math.random() * h);
      if (this.walkable(x, y)) return { tx: x, ty: y };
    }
    return undefined;
  }

  /** Path as feet waypoints (tile centres) in world pixels, excluding the start tile. */
  find(from: { x: number; y: number }, to: { tx: number; ty: number }): { x: number; y: number }[] | null {
    const sx = Math.floor(from.x / TILE);
    const sy = Math.floor(from.y / TILE);
    let result: { x: number; y: number }[] | null = null;
    this.easystar.findPath(sx, sy, to.tx, to.ty, (path) => {
      result = path ? path.slice(1).map((p) => ({ x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2 })) : null;
    });
    this.easystar.calculate(); // synchronous mode: callback has run
    return result;
  }
}
