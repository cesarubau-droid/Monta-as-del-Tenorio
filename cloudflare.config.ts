import { bindings, defineConfig } from 'cf/config';

// Astro adds the entrypoint and the ASSETS binding. Values of these secrets are set in the
// Cloudflare dashboard (Settings → Variables and Secrets) or in .dev.vars for local tests.
export default defineConfig({
  worker: {
    name: 'montanasdeltenoriopage',
    compatibilityDate: '2026-12-16',
    observability: { enabled: true },
    env: {
      DATABASE_URL: bindings.secret(),
      ADMIN_PASSWORD: bindings.secret(),
      ADMIN_SESSION_SECRET: bindings.secret(),
      GOOGLE_SHEETS_WEBHOOK_URL: bindings.secret(),
      GOOGLE_SHEETS_WEBHOOK_SECRET: bindings.secret(),
      DEPLOY_HOOK_URL: bindings.secret(),
    },
  },
});
