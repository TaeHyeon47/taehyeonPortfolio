import Phaser from 'phaser';
import type { Villager } from '../../content/types.ts';
import { TILE } from '../config.ts';
import type { NpcSpawn } from '../tiled.ts';
import type { Bubbles } from './Bubbles.ts';
import type { PathFinder } from './PathMove.ts';
import { createCharacterAnimations } from './Player.ts';
import { Walker } from './Walker.ts';

const TALK_RADIUS = 48;
const TALK_COOLDOWN = 8000;
const SPEED = 55;

interface Npc {
  def: Villager;
  walker: Walker;
  home: { tx: number; ty: number };
  radius: number;
  nextMoveAt: number;
  lastSpoke: number;
  line: number;
}

/** LPC villagers wandering around their spot; they stop and say a line when the player walks up. */
export class Villagers {
  readonly npcs: Npc[] = [];
  private readonly finder: PathFinder;
  private readonly bubbles: Bubbles;

  constructor(scene: Phaser.Scene, finder: PathFinder, bubbles: Bubbles, spawns: NpcSpawn[], defs: Villager[]) {
    this.finder = finder;
    this.bubbles = bubbles;
    for (const spawn of spawns) {
      const def = defs.find((d) => d.id === spawn.npc);
      if (!def || !scene.textures.exists(def.id)) continue;
      createCharacterAnimations(scene.anims, def.id);
      const sprite = scene.add.sprite(spawn.x, spawn.y, def.id, 2 * 13).setOrigin(0.5, 58 / 64);
      const walker = new Walker(sprite, SPEED, { walk: (d) => `${def.id}-walk-${d}`, idle: (d) => `${def.id}-idle-${d}` });
      this.npcs.push({
        def,
        walker,
        home: { tx: Math.floor(spawn.x / TILE), ty: Math.floor(spawn.y / TILE) },
        radius: spawn.radius,
        nextMoveAt: Phaser.Math.Between(500, 3000),
        lastSpoke: -TALK_COOLDOWN,
        line: 0,
      });
    }
  }

  /** quiet: the player is talking (intro lines) — don't talk over them. */
  update(time: number, delta: number, player: { x: number; y: number } | null, quiet = false): void {
    for (const npc of this.npcs) {
      const s = npc.walker.sprite;
      const near = player && Phaser.Math.Distance.Between(s.x, s.y, player.x, player.y) < TALK_RADIUS;
      if (near && player) {
        if (npc.walker.moving) npc.walker.stop();
        npc.walker.faceTowards(player.x, player.y);
        if (!quiet && time - npc.lastSpoke > TALK_COOLDOWN) {
          npc.lastSpoke = time;
          this.bubbles.say(npc, () => ({ x: s.x, y: s.y - 54 }), npc.def.lines[npc.line % npc.def.lines.length], 3800);
          npc.line++;
        }
        npc.nextMoveAt = time + 2500;
        continue;
      }
      if (npc.walker.update(delta)) npc.nextMoveAt = time + Phaser.Math.Between(2000, 5000);
      if (!npc.walker.moving && time > npc.nextMoveAt) {
        npc.nextMoveAt = time + Phaser.Math.Between(1500, 4000);
        const to = this.finder.randomWalkableNear(npc.home.tx, npc.home.ty, npc.radius);
        const path = to && this.finder.find({ x: s.x, y: s.y }, to);
        if (path && path.length && path.length <= npc.radius * 3) npc.walker.setPath(path);
      }
    }
  }
}
