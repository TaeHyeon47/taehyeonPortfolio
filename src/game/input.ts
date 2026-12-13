// Keyboard state from DOM `event.code` instead of Phaser's keyCode-based keyboard plugin:
// codes are layout/IME independent, so WASD keeps working while the Korean IME is on,
// and nothing is captured globally (forms in cards receive every key).

const DIRS: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
const ACTION = new Set(['Space', 'Enter', 'NumpadEnter']);

export class KeyInput {
  private held = new Set<string>();
  private actionQueued = false;
  enabled = true;
  private readonly focusRoot: HTMLElement;

  constructor(focusRoot: HTMLElement) {
    this.focusRoot = focusRoot;
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', this.clear);
  }

  /** Only react while the game (or nothing in particular) has focus. */
  private accepts(e: KeyboardEvent): boolean {
    if (!this.enabled || e.altKey || e.ctrlKey || e.metaKey) return false;
    const active = document.activeElement;
    return active === document.body || active === null || this.focusRoot.contains(active);
  }

  private onDown = (e: KeyboardEvent) => {
    if (!this.accepts(e)) return;
    if (DIRS[e.code]) {
      this.held.add(DIRS[e.code]);
      e.preventDefault();
    } else if (ACTION.has(e.code)) {
      if (!e.repeat) this.actionQueued = true;
      e.preventDefault();
    }
  };

  private onUp = (e: KeyboardEvent) => {
    if (DIRS[e.code]) this.held.delete(DIRS[e.code]);
  };

  clear = (): void => {
    this.held.clear();
    this.actionQueued = false;
  };

  isDown(dir: 'up' | 'down' | 'left' | 'right'): boolean {
    return this.enabled && this.held.has(dir);
  }

  get anyDirection(): boolean {
    return this.enabled && this.held.size > 0;
  }

  /** True once per action key press. */
  consumeAction(): boolean {
    const v = this.actionQueued && this.enabled;
    this.actionQueued = false;
    return v;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onDown);
    window.removeEventListener('keyup', this.onUp);
    window.removeEventListener('blur', this.clear);
  }
}
