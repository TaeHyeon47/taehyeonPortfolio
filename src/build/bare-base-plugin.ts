// `/game` (no trailing slash) is the public address: Next.js serves the built game there.
// Vite only answers `/game/`, so the dev and preview servers treat both the same.
import type { Connect, Plugin } from 'vite';

export function bareBasePlugin(base: string): Plugin {
  const bare = base.replace(/\/$/, '');
  const middleware: Connect.NextHandleFunction = (req, _res, next) => {
    const [path, query] = (req.url ?? '').split('?', 2);
    if (path === bare) req.url = base + (query === undefined ? '' : `?${query}`);
    next();
  };
  return {
    name: 'bare-base',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}
