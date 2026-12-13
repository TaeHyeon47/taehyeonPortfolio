import { defineConfig, type ProxyOptions } from 'vite';
import { resumeHtmlPlugin } from './src/build/html-plugin.ts';
import { previousPortfolioPlugin } from './src/build/previous-portfolio-plugin.ts';

// The game is served at the root of jotaehyeon.com. The previous portfolio (Next.js) shares the domain:
// on the server Caddy sends its paths to Next.js (README "배포"); in `vite` / `vite preview` this proxy does the same,
// and `vite` also starts the previous portfolio's `next dev` (src/build/previous-portfolio-plugin.ts).
const PREVIOUS_PORT = 3000;
/** Paths owned by the previous portfolio (`*` = prefix). Keep in sync with the Caddyfile in README. */
const PREVIOUS_PATHS = [
  '/v2',
  '/resume',
  '/projects',
  '/admin',
  '/api',
  '/_next',
  '/__nextjs*',
  '/images',
  '/videos',
  '/planning',
  '/legacy',
  '/favicon.ico',
  '/icon.svg',
  '/apple-icon.png',
];
const patterns = PREVIOUS_PATHS.map((p) => (p.endsWith('*') ? `^${p.slice(0, -1)}` : `^${p.replace('.', '\\.')}(?=[/?]|$)`));
const proxy: Record<string, ProxyOptions> = Object.fromEntries(
  patterns.map((re) => [re, { target: `http://localhost:${PREVIOUS_PORT}`, ws: re.startsWith('^/_next') }]),
);
const ownedByPrevious = (path: string) => patterns.some((re) => new RegExp(re).test(path));

export default defineConfig({
  base: '/',
  plugins: [resumeHtmlPlugin(), previousPortfolioPlugin({ port: PREVIOUS_PORT, owns: ownedByPrevious })],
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
