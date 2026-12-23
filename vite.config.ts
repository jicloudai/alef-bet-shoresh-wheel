import { defineConfig } from 'vite';

export default defineConfig({
  // relative URLs, so dist/ works from any folder of any static host
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
  plugins: [{
    // same-origin files need no CORS mode, and some sandboxed hosts refuse it
    name: 'no-crossorigin-attr',
    transformIndexHtml: { order: 'post', handler: (html: string) => html.replace(/ crossorigin/g, '') },
  }],
});
