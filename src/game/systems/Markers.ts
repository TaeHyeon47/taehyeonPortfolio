import Phaser from 'phaser';
import { DEPTH, FONT } from '../config.ts';
import type { InteractZone } from '../tiled.ts';

const INFO = 'marker-info';
const SEEN = 'marker-seen';

function ensureTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(INFO)) return;
  for (const [key, fill] of [
    [INFO, 0xe8893a],
    [SEEN, 0xf4f1ea],
  ] as const) {
    const g = scene.make.graphics({}, false);
    g.fillStyle(0x1f1a14, 1).fillRect(0, 0, 14, 14); // outline
    g.fillStyle(fill, 1).fillRect(2, 2, 10, 10);
    g.fillStyle(key === INFO ? 0xffffff : 0xe8893a, 1).fillRect(5, 5, 4, 4); // inner dot
    g.generateTexture(key, 14, 14);
    g.destroy();
  }
}

/** Floating square markers with labels above every spot (orange = info, white = already seen). */
export class Markers {
  private readonly items = new Map<
    string,
    { icon: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; baseY: number; phase: number }
  >();

  constructor(scene: Phaser.Scene, zones: InteractZone[], labelOf: (contentId: string) => string, isSeen: (contentId: string) => boolean) {
    ensureTextures(scene);
    zones.forEach((z, i) => {
      const x = Math.round(z.hit.x + z.hit.w / 2);
      const baseY = Math.round(z.hit.y - 6);
      const icon = scene.add
        .image(x, baseY, isSeen(z.contentId) ? SEEN : INFO)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels);
      const label = scene.add
        .text(x, baseY - 16, labelOf(z.contentId), {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#ffffff',
          stroke: '#1f1a14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.labels);
      this.items.set(z.contentId, { icon, label, baseY, phase: i * 0.7 });
    });
  }

  setSeen(contentId: string): void {
    this.items.get(contentId)?.icon.setTexture(SEEN);
  }

  update(time: number): void {
    for (const m of this.items.values()) {
      const bob = Math.round(Math.sin(time / 260 + m.phase) * 2);
      m.icon.y = m.baseY + bob;
      m.label.y = m.baseY - 16 + bob;
    }
  }
}
