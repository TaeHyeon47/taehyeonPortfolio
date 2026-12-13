import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import { facingFor, type Direction } from './Player.ts';

/** Animation keys for a walking creature. */
export interface WalkerAnims {
  walk: (dir: Direction) => string;
  idle: (dir: Direction) => string;
}

/**
 * Kinematic path follower for villagers and animals (no physics bodies: paths already avoid blocked tiles).
 * The sprite's origin is set at the feet, so sprite.x / sprite.y is the ground position.
 */
export class Walker {
  readonly sprite: Phaser.GameObjects.Sprite;
  facing: Direction = 'down';
  speed: number;
  private path: { x: number; y: number }[] = [];
  private readonly anims: WalkerAnims;

  constructor(sprite: Phaser.GameObjects.Sprite, speed: number, anims: WalkerAnims) {
    this.sprite = sprite;
    this.speed = speed;
    this.anims = anims;
    sprite.anims.play(anims.idle('down'));
  }

  get moving(): boolean {
    return this.path.length > 0;
  }

  setPath(points: { x: number; y: number }[]): void {
    this.path = points;
  }

  stop(): void {
    this.path = [];
    this.sprite.anims.play(this.anims.idle(this.facing), true);
  }

  face(dir: Direction): void {
    this.facing = dir;
    this.sprite.anims.play(this.moving ? this.anims.walk(dir) : this.anims.idle(dir), true);
  }

  faceTowards(x: number, y: number): void {
    const dx = x - this.sprite.x;
    const dy = y - this.sprite.y;
    this.face(Math.abs(dx) > Math.abs(dy) ? facingFor(Math.sign(dx), 0, this.facing) : facingFor(0, Math.sign(dy), this.facing));
  }

  /** Advances along the path; returns true on the frame the destination is reached. */
  update(deltaMs: number): boolean {
    if (!this.path.length) return false;
    let budget = (this.speed * deltaMs) / 1000;
    let arrived = false;
    while (budget > 0 && this.path.length) {
      const target = this.path[0];
      const dx = target.x - this.sprite.x;
      const dy = target.y - this.sprite.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01) this.facing = facingFor(Math.abs(dx) > 0.5 ? Math.sign(dx) : 0, Math.abs(dy) > 0.5 ? Math.sign(dy) : 0, this.facing);
      if (dist <= budget) {
        this.sprite.setPosition(target.x, target.y);
        budget -= dist;
        this.path.shift();
        arrived = this.path.length === 0;
      } else {
        this.sprite.setPosition(this.sprite.x + (dx / dist) * budget, this.sprite.y + (dy / dist) * budget);
        budget = 0;
      }
    }
    this.sprite.anims.play(this.path.length ? this.anims.walk(this.facing) : this.anims.idle(this.facing), true);
    this.sprite.setDepth(DEPTH.player + this.sprite.y / 10000);
    return arrived;
  }
}
