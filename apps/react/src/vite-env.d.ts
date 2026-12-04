/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAP_BASEMAP?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
