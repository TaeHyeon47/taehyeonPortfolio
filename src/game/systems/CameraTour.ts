import Phaser from 'phaser';

/** Slow camera tour behind the landing screen (attract mode). */
export class CameraTour {
  private readonly cam: Phaser.Cameras.Scene2D.Camera;
  private readonly scene: Phaser.Scene;
  private readonly points: { x: number; y: number }[];
  private index = 0;
  private running = false;
  private timer?: Phaser.Time.TimerEvent;
  private readonly opts: { legMs: number; holdMs: number };

  constructor(scene: Phaser.Scene, points: { x: number; y: number }[], opts = { legMs: 7000, holdMs: 1800 }) {
    this.scene = scene;
    this.cam = scene.cameras.main;
    this.points = points;
    this.opts = opts;
  }

  start(): void {
    if (!this.points.length) return;
    this.running = true;
    this.cam.stopFollow();
    this.cam.centerOn(this.points[0].x, this.points[0].y);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.next();
  }

  private next(): void {
    if (!this.running) return;
    this.index = (this.index + 1) % this.points.length;
    const p = this.points[this.index];
    this.cam.pan(p.x, p.y, this.opts.legMs, 'Sine.easeInOut', true, (_cam: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      if (progress === 1 && this.running) this.timer = this.scene.time.delayedCall(this.opts.holdMs, () => this.next());
    });
  }

  stop(): void {
    this.running = false;
    this.timer?.remove();
    this.cam.panEffect.reset();
  }
}
