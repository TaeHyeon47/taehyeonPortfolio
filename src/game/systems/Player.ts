import Phaser from 'phaser';
import { DEPTH, FEET_OFFSET_Y, PLAYER_BODY, PLAYER_SPEED } from '../config.ts';
import type { KeyInput } from '../input.ts';

// Character sheets = LPC rows 8–11 (walk) + 22–25 (idle); 13 columns; direction order up, left, down, right.
const COLS = 13;
const DIRECTIONS = ['up', 'left', 'down', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** Creates `<key>-walk-<dir>` and `<key>-idle-<dir>` animations for an LPC character texture. */
export function createCharacterAnimations(anims: Phaser.Animations.AnimationManager, key: string): void {
  DIRECTIONS.forEach((dir, row) => {
    if (anims.exists(`${key}-walk-${dir}`)) return;
    anims.create({
      key: `${key}-walk-${dir}`,
      frames: anims.generateFrameNumbers(key, { start: row * COLS + 1, end: row * COLS + 8 }),
      frameRate: 12,
      repeat: -1,
    });
    anims.create({
      key: `${key}-idle-${dir}`,
      frames: anims.generateFrameNumbers(key, { frames: [(row + 4) * COLS, (row + 4) * COLS, (row + 4) * COLS + 1] }),
      frameRate: 2,
      repeat: -1,
    });
  });
}

/** Facing direction for a movement vector (horizontal wins on diagonals). */
export const facingFor = (vx: number, vy: number, fallback: Direction): Direction =>
  vx ? (vx > 0 ? 'right' : 'left') : vy ? (vy > 0 ? 'down' : 'up') : fallback;

export class Player {
  readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  facing: Direction = 'down';
  private path: { x: number; y: number }[] = [];
  private onArrive?: () => void;

  constructor(scene: Phaser.Scene, feetX: number, feetY: number) {
    this.sprite = scene.physics.add.sprite(feetX, feetY - FEET_OFFSET_Y, 'player', 2 * COLS);
    this.sprite.setSize(PLAYER_BODY.width, PLAYER_BODY.height).setOffset(PLAYER_BODY.offsetX, PLAYER_BODY.offsetY);
    this.sprite.setDepth(DEPTH.player);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.anims.play('player-idle-down');
  }

  /** Centre of the feet body — the point used for zones and pathfinding. */
  get feet(): { x: number; y: number } {
    const b = this.sprite.body;
    return { x: b.center.x, y: b.center.y };
  }

  placeFeetAt(x: number, y: number): void {
    this.stopPath();
    this.sprite.body.reset(x, y - FEET_OFFSET_Y);
  }

  followPath(points: { x: number; y: number }[], onArrive?: () => void): void {
    this.path = points;
    this.onArrive = onArrive;
  }

  stopPath(): void {
    this.path = [];
    this.onArrive = undefined;
  }

  get isPathing(): boolean {
    return this.path.length > 0;
  }

  update(keys: KeyInput, canMove: boolean): void {
    let vx = 0;
    let vy = 0;
    if (canMove && keys.anyDirection) {
      this.stopPath();
      vx = (keys.isDown('right') ? 1 : 0) - (keys.isDown('left') ? 1 : 0);
      vy = (keys.isDown('down') ? 1 : 0) - (keys.isDown('up') ? 1 : 0);
    } else if (canMove && this.path.length) {
      const target = this.path[0];
      const { x, y } = this.feet;
      const dx = target.x - x;
      const dy = target.y - y;
      if (Math.hypot(dx, dy) < 3) {
        this.path.shift();
        if (!this.path.length) {
          const done = this.onArrive;
          this.onArrive = undefined;
          done?.();
        }
      } else {
        vx = Math.abs(dx) > 2 ? Math.sign(dx) : 0;
        vy = Math.abs(dy) > 2 ? Math.sign(dy) : 0;
      }
    }

    const len = Math.hypot(vx, vy) || 1;
    this.sprite.setVelocity((vx / len) * PLAYER_SPEED, (vy / len) * PLAYER_SPEED);

    if (vx || vy) {
      this.facing = facingFor(vx, vy, this.facing);
      this.sprite.anims.play(`player-walk-${this.facing}`, true);
    } else {
      this.sprite.anims.play(`player-idle-${this.facing}`, true);
    }
    this.sprite.setDepth(DEPTH.player + this.feet.y / 10000);
  }
}
