import Phaser from 'phaser';
import { DEPTH, FONT } from '../config.ts';
import type { Player } from './Player.ts';

const SPARK = 'spark';

function ensureSpark(scene: Phaser.Scene): void {
  if (scene.textures.exists(SPARK)) return;
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
  g.generateTexture(SPARK, 4, 4);
  g.destroy();
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Peter Oravec style fast travel: the player dissolves into a spark trail that flies along an arc
 * to the destination, bursts, shows the place name and re-materialises. Resolves when landed.
 */
export function flyTo(scene: Phaser.Scene, player: Player, to: { x: number; y: number }, title: string): Promise<void> {
  const cam = scene.cameras.main;
  if (reduceMotion()) {
    player.placeFeetAt(to.x, to.y);
    return Promise.resolve();
  }
  ensureSpark(scene);
  const from = player.feet;
  const sprite = player.sprite;
  player.stopPath();
  sprite.setVelocity(0, 0);

  const burst = scene.add
    .particles(0, 0, SPARK, {
      speed: { min: 40, max: 160 },
      lifespan: { min: 300, max: 650 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffe08a, 0xff9a3c, 0xffffff],
      blendMode: 'ADD',
      emitting: false,
    })
    .setDepth(DEPTH.prompt);
  const trail = scene.add
    .particles(0, 0, SPARK, {
      speed: { min: 5, max: 40 },
      lifespan: { min: 250, max: 500 },
      scale: { start: 1.4, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffd36b, 0xff8a3d, 0xffffff],
      blendMode: 'ADD',
      frequency: 12,
      quantity: 3,
      emitting: false,
    })
    .setDepth(DEPTH.prompt);

  const orb = { x: from.x, y: from.y - 24 };
  const end = { x: to.x, y: to.y - 24 };
  const dist = Phaser.Math.Distance.BetweenPoints(orb, end);
  const ctrl = { x: (orb.x + end.x) / 2, y: Math.min(orb.y, end.y) - Math.min(220, dist * 0.35) };
  const duration = Phaser.Math.Clamp((dist / 700) * 1000, 600, 1300);

  return new Promise((resolve) => {
    burst.explode(28, orb.x, orb.y);
    scene.tweens.add({ targets: sprite, scaleY: 0.1, scaleX: 1.3, alpha: 0, duration: 160, ease: 'Quad.easeIn' });
    trail.startFollow(orb);
    trail.start();
    cam.startFollow(orb, true, 0.15, 0.15);
    const t = { v: 0 };
    scene.tweens.add({
      targets: t,
      v: 1,
      delay: 120,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const u = 1 - t.v;
        orb.x = u * u * from.x + 2 * u * t.v * ctrl.x + t.v * t.v * end.x;
        orb.y = u * u * (from.y - 24) + 2 * u * t.v * ctrl.y + t.v * t.v * end.y;
      },
      onComplete: () => {
        trail.stop();
        burst.explode(40, end.x, end.y);
        player.placeFeetAt(to.x, to.y);
        sprite.setScale(1.3, 0.1);
        scene.tweens.add({ targets: sprite, scaleX: 1, scaleY: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
        cam.startFollow(sprite, true);
        const label = scene.add
          .text(Math.round(end.x), Math.round(end.y - 44), title, {
            fontFamily: FONT,
            fontSize: '32px',
            color: '#ffffff',
            stroke: '#3b1d0a',
            strokeThickness: 6,
          })
          .setOrigin(0.5, 1)
          .setDepth(DEPTH.prompt + 2)
          .setScale(0.4);
        scene.tweens.add({ targets: label, scale: 1, duration: 260, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: label, alpha: 0, y: label.y - 24, delay: 900, duration: 500, onComplete: () => label.destroy() });
        scene.time.delayedCall(800, () => {
          burst.destroy();
          trail.destroy();
        });
        resolve();
      },
    });
  });
}
