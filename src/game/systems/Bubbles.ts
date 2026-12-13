import Phaser from 'phaser';
import { DEPTH, FONT } from '../config.ts';

interface Bubble {
  owner: object;
  text: Phaser.GameObjects.Text;
  target: () => { x: number; y: number };
  until: number;
}

/** Speech bubbles above characters (intro lines, villagers' "did you know" lines). */
export class Bubbles {
  private readonly scene: Phaser.Scene;
  private bubbles: Bubble[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** target returns the point the bubble's tail sits on (above the head). */
  say(owner: object, target: () => { x: number; y: number }, line: string, ms = 3500): void {
    this.clear(owner);
    const text = this.scene.add
      .text(0, 0, line, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#2d2117',
        backgroundColor: '#fffaf0',
        padding: { x: 6, y: 4 },
        wordWrap: { width: 190, useAdvancedWrap: true },
        align: 'center',
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.prompt + 1);
    this.bubbles.push({ owner, text, target, until: this.scene.time.now + ms });
    this.position(this.bubbles[this.bubbles.length - 1]);
    const live = document.getElementById('sr-live');
    if (live) live.textContent = line;
  }

  clear(owner: object): void {
    this.bubbles = this.bubbles.filter((b) => {
      if (b.owner !== owner) return true;
      b.text.destroy();
      return false;
    });
  }

  isSpeaking(owner: object): boolean {
    return this.bubbles.some((b) => b.owner === owner);
  }

  update(): void {
    const now = this.scene.time.now;
    this.bubbles = this.bubbles.filter((b) => {
      if (now > b.until) {
        b.text.destroy();
        return false;
      }
      this.position(b);
      return true;
    });
  }

  private position(b: Bubble): void {
    const { x, y } = b.target();
    b.text.setPosition(Math.round(x), Math.round(y));
  }
}
