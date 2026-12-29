// Copies the built game (dist/) into the page portfolio's public/game, which serves it at jotaehyeon.com/game.
// Usage: npm run release   (then commit and push the page portfolio; the server only pulls and builds that repo)
// PREVIOUS_PORTFOLIO_DIR: folder of the page portfolio (default ~/Downloads/taehyeon-portfolio).
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '../dist');
const site = process.env.PREVIOUS_PORTFOLIO_DIR ?? join(homedir(), 'Downloads/taehyeon-portfolio');
const target = join(site, 'public/game');

if (!existsSync(join(site, 'next.config.ts'))) throw new Error(`페이지형 포트폴리오(Next.js) 폴더가 아닙니다: ${site}`);
const html = readFileSync(join(dist, 'index.html'), 'utf8');
if (!html.includes('src="/game/assets/')) throw new Error('dist/ 가 /game 용 빌드가 아닙니다. npm run build 를 먼저 실행하세요.');

rmSync(target, { recursive: true, force: true });
cpSync(dist, target, { recursive: true });
console.log(`dist/ → ${target}`);
