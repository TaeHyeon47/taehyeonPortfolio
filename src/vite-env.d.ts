/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set in .env.e2e — exposes window.__GAME__ for Playwright tests. */
  readonly VITE_E2E?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
