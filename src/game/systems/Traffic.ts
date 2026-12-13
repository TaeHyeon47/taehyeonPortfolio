import Phaser from 'phaser';
import { DEPTH } from '../config.ts';
import type { CarLane } from '../tiled.ts';

// cars.png: 192×96 frames; frame = car * 2 + (0 facing left, 1 facing right); car 1 is the police car.
const CAR_COUNT = 10;
const POLICE = 1;
const GAP = 240; // keep at least this much space to the car ahead (px)

interface Car {
  sprite: Phaser.GameObjects.Sprite;
  lights?: Phaser.GameObjects.Graphics;
  speed: number;
  dir: 1 | -1;
}

interface Lane {
  lane: CarLane;
  cars: Car[];
  nextSpawn: number;
}

/** Cars driving along the south road (Peter Oravec's city had them too). */
export class Traffic {
  private readonly scene: Phaser.Scene;
  private readonly worldWidth: number;
  private readonly lanes: Lane[];

  constructor(scene: Phaser.Scene, lanes: CarLane[], worldWidth: number) {
    this.scene = scene;
    this.worldWidth = worldWidth;
    this.lanes = lanes.map((lane) => ({ lane, cars: [], nextSpawn: Phaser.Math.Between(0, 2500) }));
    // pre-populate so the road isn't empty on the first screen
    for (const l of this.lanes) {
      for (let x = Phaser.Math.Between(100, 400); x < worldWidth; x += Phaser.Math.Between(420, 760)) this.spawn(l, x);
    }
  }

  get count(): number {
    return this.lanes.reduce((n, l) => n + l.cars.length, 0);
  }

  private spawn(l: Lane, x?: number): void {
    if (!this.scene.textures.exists('cars')) return;
    const dir: 1 | -1 = l.lane.dir === 'east' ? 1 : -1;
    const startX = x ?? (dir === 1 ? -110 : this.worldWidth + 110);
    const ahead = l.cars[l.cars.length - 1];
    if (x === undefined && ahead && Math.abs(ahead.sprite.x - startX) < GAP) return;
    const police = Math.random() < 0.12;
    const car = police ? POLICE : Phaser.Utils.Array.GetRandom([...Array(CAR_COUNT).keys()].filter((i) => i !== POLICE));
    const y = l.lane.y + l.lane.h - 4;
    const sprite = this.scene.add
      .sprite(startX, y, 'cars', car * 2 + (dir === 1 ? 1 : 0))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.player + y / 10000);
    const c: Car = { sprite, speed: Phaser.Math.Between(80, 130), dir };
    if (police)
      c.lights = this.scene.add
        .graphics()
        .setDepth(sprite.depth + 0.00001)
        .setBlendMode(Phaser.BlendModes.ADD);
    l.cars.push(c);
  }

  update(time: number, delta: number): void {
    for (const l of this.lanes) {
      if (time > l.nextSpawn) {
        this.spawn(l);
        l.nextSpawn = time + Phaser.Math.Between(3000, 7000);
      }
      // order from front to back so "the car ahead" is the previous one
      const east = l.lane.dir === 'east';
      l.cars.sort((a, b) => (east ? b.sprite.x - a.sprite.x : a.sprite.x - b.sprite.x));
      l.cars.forEach((c, i) => {
        // don't run into the car ahead
        const ahead = l.cars[i - 1];
        let speed = c.speed;
        if (ahead && Math.abs(ahead.sprite.x - c.sprite.x) < GAP) speed = Math.min(speed, ahead.speed * 0.9);
        c.speed = speed;
        c.sprite.x += (c.dir * speed * delta) / 1000;
        if (c.lights) {
          const on = Math.floor(time / 220) % 2 === 0;
          c.lights.clear();
          c.lights.fillStyle(on ? 0xff3b3b : 0x3b6bff, 0.9).fillRect(Math.round(c.sprite.x) - 10, Math.round(c.sprite.y) - 96 + 2, 9, 4);
          c.lights.fillStyle(on ? 0x3b6bff : 0xff3b3b, 0.9).fillRect(Math.round(c.sprite.x) + 1, Math.round(c.sprite.y) - 96 + 2, 9, 4);
        }
      });
      l.cars = l.cars.filter((c) => {
        const gone = c.dir === 1 ? c.sprite.x > this.worldWidth + 140 : c.sprite.x < -140;
        if (gone) {
          c.sprite.destroy();
          c.lights?.destroy();
        }
        return !gone;
      });
    }
  }
}
