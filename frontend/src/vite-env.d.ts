/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTH_API_URL: string;
  readonly VITE_HRM_API_URL: string;
  readonly VITE_PURCHASING_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
