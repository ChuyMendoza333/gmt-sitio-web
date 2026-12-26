import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@gmt/core/studio-browser': path.resolve(
        import.meta.dirname,
        'packages/core/src/browser/studioStorageAdapter.ts'
      ),
      '@gmt/core/studio': path.resolve(
        import.meta.dirname,
        'packages/core/src/studio/index.ts'
      ),
      '@gmt/core/browser': path.resolve(
        import.meta.dirname,
        'packages/core/src/browser/index.ts'
      ),
      '@gmt/core': path.resolve(import.meta.dirname, 'packages/core/src/index.ts'),
      '@gmt/content': path.resolve(import.meta.dirname, 'packages/content/src/index.ts'),
      '@gmt/ui': path.resolve(import.meta.dirname, 'packages/ui/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    globals: false,
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'packages/core/src/**/*.ts',
        'packages/content/src/motorControlPanelTemplate.ts',
        'packages/content/src/mediaManifest.ts',
        'packages/content/src/seoMetadata.ts',
        'packages/content/src/schemas/**/*.ts',
        'packages/content/src/validation/**/*.ts',
        'packages/content/src/migrations/**/*.ts',
      ],
      exclude: ['packages/core/src/types/**'],
    },
  },
});
