import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { writeSitemapFiles } from '../../scripts/generate-sitemap.mjs';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT_ASSETS_DIR = path.resolve(WORKSPACE_ROOT, 'packages/content/assets');
const PUBLIC_DIR = path.resolve(WORKSPACE_ROOT, 'public');
const DIST_DIR = path.resolve(WORKSPACE_ROOT, 'dist');

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function serveAndCopyContentAssets(outDir: string): Plugin {
  return {
    name: 'gmt-content-assets',
    configureServer(server) {
      server.middlewares.use('/src/assets', (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');
        const candidate = path.resolve(CONTENT_ASSETS_DIR, cleanUrl);
        if (!candidate.startsWith(CONTENT_ASSETS_DIR) || !fs.existsSync(candidate)) {
          next();
          return;
        }
        const stat = fs.statSync(candidate);
        if (!stat.isFile()) {
          next();
          return;
        }
        const ext = path.extname(candidate).toLowerCase();
        res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
        fs.createReadStream(candidate).pipe(res);
      });
    },
    closeBundle(error?: Error) {
      if (error) return;
      const distAssets = path.resolve(outDir, 'src/assets');
      if (fs.existsSync(outDir) && fs.existsSync(CONTENT_ASSETS_DIR)) {
        fs.cpSync(CONTENT_ASSETS_DIR, distAssets, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig(() => {
  return {
    publicDir: PUBLIC_DIR,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'generate-gmt-sitemap',
        apply: 'build',
        buildStart() {
          writeSitemapFiles({ rootDir: WORKSPACE_ROOT, includeDist: false });
        },
        closeBundle(error?: Error) {
          if (error) return;
          writeSitemapFiles({ rootDir: WORKSPACE_ROOT, includeDist: true });
        },
      },
      serveAndCopyContentAssets(DIST_DIR),
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@gmt/core/browser': path.resolve(WORKSPACE_ROOT, 'packages/core/src/browser/index.ts'),
        '@gmt/core': path.resolve(WORKSPACE_ROOT, 'packages/core/src/index.ts'),
        '@gmt/content': path.resolve(WORKSPACE_ROOT, 'packages/content/src/index.ts'),
        '@gmt/ui/theme.css': path.resolve(WORKSPACE_ROOT, 'packages/ui/src/styles/theme.css'),
        '@gmt/ui': path.resolve(WORKSPACE_ROOT, 'packages/ui/src/index.ts'),
      },
    },
    build: {
      outDir: DIST_DIR,
      emptyOutDir: true,
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
