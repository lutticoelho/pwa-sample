/// <reference types="vite/client" />

declare const __RELEASE__: {
  version: string;
  commit: string | null;
  buildDate: string;
};

declare const __APP_MANIFEST__: Pick<
  typeof import('../public/manifest.json'),
  'shortcuts' | 'share_target' | 'file_handlers' | 'protocol_handlers'
>;
