import { defineConfig, type ProxyOptions } from 'vite';
import { BASE } from './src/base.ts';
import { bareBasePlugin } from './src/build/bare-base-plugin.ts';
import { resumeHtmlPlugin } from './src/build/html-plugin.ts';
import { previousPortfolioPlugin } from './src/build/previous-portfolio-plugin.ts';

// The game is served at jotaehyeon.com/game; every other path belongs to the page portfolio (Next.js).
// In production Next.js serves the built game from its public/game folder (`npm run release`).
// In `vite` / `vite preview` this proxy sends the other paths to Next.js, and `vite` also starts its `next dev`
// (src/build/previous-portfolio-plugin.ts), so one address shows the whole site.
const PREVIOUS_PORT = 3000;
const NOT_GAME = `^/(?!${BASE.slice(1, -1)}(?:[/?]|$))`;
const proxy: Record<string, ProxyOptions> = { [NOT_GAME]: { target: `http://localhost:${PREVIOUS_PORT}`, ws: true } };
const ownedByPrevious = (path: string) => new RegExp(NOT_GAME).test(path);

export default defineConfig({
  base: BASE,
  plugins: [bareBasePlugin(BASE), resumeHtmlPlugin(), previousPortfolioPlugin({ port: PREVIOUS_PORT, owns: ownedByPrevious })],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        // Phaser in its own long-cacheable chunk, only fetched when the game starts.
        codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser/ }] },
      },
    },
  },
  server: { port: 5173, proxy },
  preview: { proxy },
});
