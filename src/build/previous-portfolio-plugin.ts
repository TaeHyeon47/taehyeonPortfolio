// Dev server only: every path except /game (/, /resume, /projects/…) works locally the same way as on jotaehyeon.com.
// When `vite` starts, the page portfolio (Next.js, a separate project) is started too — `next dev` on its own port —
// and Vite's proxy (vite.config.ts) forwards those paths to it. Requests wait while Next.js is still starting.
// PREVIOUS_PORTFOLIO_DIR: folder of the previous portfolio (default ~/Downloads/taehyeon-portfolio). PREVIOUS_PORTFOLIO=off: don't start it.
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';

interface Options {
  /** Port Next.js listens on (the proxy target). */
  port: number;
  /** Does this request path belong to the previous portfolio? */
  owns: (path: string) => boolean;
}

// Survives Vite's own restarts (e.g. after editing vite.config.ts) so Next.js is started once per `vite` process.
const state = globalThis as typeof globalThis & { __previousPortfolio?: ChildProcess };

const isOpen = (port: number) =>
  new Promise<boolean>((resolve) => {
    const socket = connect({ port, host: 'localhost' });
    socket.once('connect', () => (socket.destroy(), resolve(true)));
    socket.once('error', () => resolve(false));
  });

async function waitForPort(port: number, ms: number): Promise<boolean> {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 300))) if (await isOpen(port)) return true;
  return false;
}

const page = (title: string, body: string) =>
  `<!doctype html><meta charset="utf-8"><title>${title}</title><body style="font:16px/1.7 system-ui,sans-serif;max-width:640px;margin:15vh auto;padding:0 16px"><h1 style="font-size:20px">${title}</h1>${body}</body>`;

export function previousPortfolioPlugin({ port, owns }: Options): Plugin {
  const dir = process.env.PREVIOUS_PORTFOLIO_DIR ?? join(homedir(), 'Downloads/taehyeon-portfolio');
  const nextBin = join(dir, 'node_modules/next/dist/bin/next');
  let problem = '';

  return {
    name: 'previous-portfolio',
    apply: 'serve',
    async configureServer(server) {
      const log = server.config.logger;
      if (process.env.PREVIOUS_PORTFOLIO === 'off') problem = 'PREVIOUS_PORTFOLIO=off 로 실행해서 페이지형 포트폴리오를 켜지 않았습니다.';
      else if (!existsSync(join(dir, 'package.json')))
        problem = `페이지형 포트폴리오 폴더가 없습니다: <code>${dir}</code><br>PREVIOUS_PORTFOLIO_DIR 로 폴더를 지정하세요.`;
      else if (!existsSync(nextBin))
        problem = `페이지형 포트폴리오에 패키지가 설치되지 않았습니다. <code>${dir}</code> 에서 <code>npm install</code> 을 실행하세요.`;
      else if (state.__previousPortfolio?.exitCode === null || (await isOpen(port))) {
        // already running (started by an earlier Vite restart, or by hand)
      } else {
        log.info(`[next] 페이지형 포트폴리오(Next.js)를 켭니다 → /, /resume, /projects/…`);
        const child = spawn(process.execPath, [nextBin, 'dev', '--port', String(port)], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
        // only errors and the ready line, so the game's own log stays readable
        const relay = (chunk: Buffer) => {
          for (const line of chunk.toString().split('\n')) if (/error|Error|⨯|✓ Ready/.test(line)) log.info(`[next] ${line.trim()}`);
        };
        child.stdout?.on('data', relay);
        child.stderr?.on('data', relay);
        child.on('exit', (code) => code && log.warn(`[next] 페이지형 포트폴리오(Next.js)가 종료됐습니다 (code ${code}).`));
        state.__previousPortfolio = child;
        const stop = () => child.exitCode === null && child.kill('SIGTERM');
        process.once('exit', stop);
        process.once('SIGINT', () => (stop(), process.exit(130)));
        process.once('SIGTERM', () => (stop(), process.exit(143)));
      }

      // Runs before Vite's proxy: hold requests until Next.js is up, or explain why it isn't.
      server.middlewares.use(async (req, res, next) => {
        if (!owns((req.url ?? '/').split('?')[0])) return next();
        if (!problem && (await waitForPort(port, 60_000))) return next();
        res.statusCode = 503;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(
          page(
            '페이지형 포트폴리오를 열 수 없습니다',
            `<p>${problem || `Next.js 서버(포트 ${port})가 응답하지 않습니다. 터미널의 [next] 로그를 확인하세요.`}</p><p><a href="/game">게임형 포트폴리오 열기</a></p>`,
          ),
        );
      });
    },
  };
}
