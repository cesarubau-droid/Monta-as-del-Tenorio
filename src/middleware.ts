import { defineMiddleware } from 'astro:middleware';
import { securityHeaders } from './lib/security-headers';

// Cloudflare applies public/_headers only to static files; this covers the API and /admin.
export const onRequest = defineMiddleware(async (_context, next) => {
  const original = await next();
  // Some responses (static files, redirects) arrive with locked headers: copy them first.
  let response = original;
  try {
    response.headers.set('X-Content-Type-Options', securityHeaders['X-Content-Type-Options']);
  } catch {
    response = new Response(original.body, original);
  }
  for (const [name, value] of Object.entries(securityHeaders)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
});
