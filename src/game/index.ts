// Game entry, loaded on demand (dynamic import) so the landing page stays light.
import Phaser from 'phaser';
import { bus } from '../ui/bus.ts';
import { computeView, FONT } from './config.ts';
import { PreloaderScene } from './scenes/Preloader.ts';
import { WorldScene } from './scenes/World.ts';

export interface GameHandle {
  game: Phaser.Game;
  /** Leave the landing camera tour and give the player control. */
  play(): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}

async function loadFont(): Promise<void> {
  try {
    await document.fonts.load(`16px "${FONT}"`, '가');
  } catch {
    // fall back to whatever font is available; text stays readable
  }
}

export async function startGame(root: HTMLElement): Promise<GameHandle> {
  await loadFont();
  const size = () => computeView(root.clientWidth || window.innerWidth, root.clientHeight || window.innerHeight);
  const view = size();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: root,
    width: view.width,
    height: view.height,
    pixelArt: true,
    backgroundColor: '#3a6b35',
    banner: false,
    disableContextMenu: true,
    input: { keyboard: false },
    scale: { mode: Phaser.Scale.NONE, zoom: view.scale },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [PreloaderScene, WorldScene],
  });

  const onResize = () => {
    const v = size();
    game.scale.setZoom(v.scale);
    game.scale.resize(v.width, v.height);
  };
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);

  if (import.meta.env.VITE_E2E) Object.assign(window, { __GAME__: game });

  return {
    game,
    play: () => bus.emit('play'),
    pause: () => game.pause(),
    resume: () => {
      game.resume();
      onResize();
    },
    destroy: () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      game.destroy(true);
    },
  };
}
