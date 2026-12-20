import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://gmt-sitio-web.pages.dev',
  output: 'static',
  build: { format: 'file', inlineStylesheets: 'never' },
  vite: { plugins: [tailwind()] },
});
