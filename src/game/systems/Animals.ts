import Phaser from 'phaser';
import { TILE } from '../config.ts';
import type { AnimalArea } from '../tiled.ts';
import type { PathFinder } from './PathMove.ts';
import type { Direction } from './Player.ts';
import { Walker } from './Walker.ts';

interface Kind {
  texture: string;
  speed: number;
  /** speed multiplier when fleeing from the player (0 = doesn't flee) */
  flee: number;
  origin: [number, number];
  idleMs: [number, number];
  walk: (dir: Direction) => number[];
  idle: (dir: Direction) => number[];
  idleRate: number;
}

// cat-rat-dog.png: 32×32, 9 columns, 3 frames per direction, rows down/left/right/up (dog rows start at 4)
const ROW_CRD: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
const crd = (col0: number, rowBase: number) => ({
  walk: (d: Direction) => [0, 1, 2, 1].map((f) => (rowBase + ROW_CRD[d]) * 9 + col0 + f),
  idle: (d: Direction) => [(rowBase + ROW_CRD[d]) * 9 + col0 + 1],
});
// rabbit.png: 72×64, 4 columns; rows hop up/left/down/right, then munch up/left/down/right
const ROW_RABBIT: Record<Direction, number> = { up: 0, left: 1, down: 2, right: 3 };

const KINDS: Record<string, Kind> = {
  rabbit: {
    texture: 'rabbit',
    speed: 70,
    flee: 2.2,
    origin: [0.5, 0.78],
    idleMs: [1500, 5000],
    walk: (d) => [0, 1, 2, 3].map((f) => ROW_RABBIT[d] * 4 + f),
    idle: (d) => [0, 1, 2, 3, 2, 1].map((f) => (ROW_RABBIT[d] + 4) * 4 + f),
    idleRate: 5,
  },
  rat: { texture: 'cat-rat-dog', speed: 85, flee: 1.6, origin: [0.5, 0.8], idleMs: [800, 3000], ...crd(0, 0), idleRate: 2 },
  'cat-white': { texture: 'cat-rat-dog', speed: 38, flee: 0, origin: [0.5, 0.9], idleMs: [3000, 8000], ...crd(3, 0), idleRate: 2 },
  'cat-black': { texture: 'cat-rat-dog', speed: 38, flee: 0, origin: [0.5, 0.9], idleMs: [3000, 8000], ...crd(6, 0), idleRate: 2 },
  dog: { texture: 'cat-rat-dog', speed: 60, flee: 0, origin: [0.5, 0.9], idleMs: [2000, 6000], ...crd(0, 4), idleRate: 2 },
};
const DIRS: Direction[] = ['up', 'left', 'down', 'right'];
const FLEE_RADIUS = 72;

interface Animal {
  kind: Kind;
  walker: Walker;
  area: AnimalArea;
  nextMoveAt: number;
  fleeing: boolean;
}

export class Animals {
  readonly animals: Animal[] = [];
  private readonly finder: PathFinder;

  constructor(scene: Phaser.Scene, finder: PathFinder, areas: AnimalArea[]) {
    this.finder = finder;
    for (const [name, kind] of Object.entries(KINDS)) {
      if (!scene.textures.exists(kind.texture)) continue;
      for (const dir of DIRS) {
        const walkKey = `${name}-walk-${dir}`;
        if (scene.anims.exists(walkKey)) continue;
        scene.anims.create({
          key: walkKey,
          frames: scene.anims.generateFrameNumbers(kind.texture, { frames: kind.walk(dir) }),
          frameRate: 10,
          repeat: -1,
        });
        scene.anims.create({
          key: `${name}-idle-${dir}`,
          frames: scene.anims.generateFrameNumbers(kind.texture, { frames: kind.idle(dir) }),
          frameRate: kind.idleRate,
          repeat: -1,
        });
      }
    }
    for (const area of areas) {
      const kind = KINDS[area.kind];
      if (!kind || !scene.textures.exists(kind.texture)) continue;
      for (let i = 0; i < area.count; i++) {
        const spot = this.finder.randomWalkableIn(area);
        if (!spot) continue;
        const sprite = scene.add.sprite(spot.tx * TILE + TILE / 2, spot.ty * TILE + TILE / 2, kind.texture).setOrigin(...kind.origin);
        const walker = new Walker(sprite, kind.speed, { walk: (d) => `${area.kind}-walk-${d}`, idle: (d) => `${area.kind}-idle-${d}` });
        walker.face(Phaser.Utils.Array.GetRandom(DIRS));
        this.animals.push({ kind, walker, area, nextMoveAt: Phaser.Math.Between(300, 4000), fleeing: false });
      }
    }
  }

  update(time: number, delta: number, player: { x: number; y: number } | null): void {
    for (const a of this.animals) {
      const s = a.walker.sprite;
      if (player && a.kind.flee && !a.fleeing && Phaser.Math.Distance.Between(s.x, s.y, player.x, player.y) < FLEE_RADIUS) {
        // run to the spot in the area farthest from the player
        let best: { tx: number; ty: number } | undefined;
        let bestD = -1;
        for (let i = 0; i < 8; i++) {
          const spot = this.finder.randomWalkableIn(a.area);
          if (!spot) continue;
          const d = Phaser.Math.Distance.Between(spot.tx * TILE, spot.ty * TILE, player.x, player.y);
          if (d > bestD) {
            bestD = d;
            best = spot;
          }
        }
        const path = best && this.finder.find({ x: s.x, y: s.y }, best);
        if (path?.length) {
          a.walker.speed = a.kind.speed * a.kind.flee;
          a.walker.setPath(path);
          a.fleeing = true;
        }
      }
      if (a.walker.update(delta)) {
        a.walker.speed = a.kind.speed;
        a.fleeing = false;
        a.nextMoveAt = time + Phaser.Math.Between(...a.kind.idleMs);
      }
      if (!a.walker.moving && time > a.nextMoveAt) {
        a.nextMoveAt = time + Phaser.Math.Between(...a.kind.idleMs);
        const to = this.finder.randomWalkableIn(a.area);
        const path = to && this.finder.find({ x: s.x, y: s.y }, to);
        if (path?.length && path.length < 14) a.walker.setPath(path);
      }
    }
  }
}
