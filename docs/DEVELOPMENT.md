# Desarrollo

Usa Node.js 24 y npm. Instala con `npm ci`. Para desarrollar, ejecuta `npm run dev:web` o `npm run dev:studio`. Para verificar utiliza `npm run test`, `npm run test:coverage`, `npm run lint`, `npm run validate:content`, `npm run build:web` y `npm run build:studio`.

Tras compilar Web, `node scripts/check-web-isolation.mjs` busca referencias administrativas conocidas en archivos de texto de `dist/`. GitHub Actions ejecuta estas comprobaciones en la rama de desarrollo. Consulta [QA_REPORT.md](../QA_REPORT.md) para resultados y limitaciones.
