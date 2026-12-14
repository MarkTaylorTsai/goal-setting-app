/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API. Empty = same origin (Vite dev proxy, or the API serving the build). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
