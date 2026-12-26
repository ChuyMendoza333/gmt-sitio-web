import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildPublicMediaManifest,
  validatePublicContent,
  validatePublicSiteConfig,
} from '../packages/content/src/index';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function main() {
  const contentPath = path.join(ROOT_DIR, 'packages', 'content', 'src', 'site-content.json');
  const configPath = path.join(ROOT_DIR, 'packages', 'content', 'src', 'site.config.json');

  const rawContent = JSON.parse(fs.readFileSync(contentPath, 'utf8')) as unknown;
  const rawConfig = JSON.parse(fs.readFileSync(configPath, 'utf8')) as unknown;

  const configCheck = validatePublicSiteConfig(rawConfig);
  const report = validatePublicContent(rawContent, rawConfig);

  if (!configCheck.valid) {
    console.error('Errores en packages/content/src/site.config.json:');
    for (const err of configCheck.errors) {
      console.error(`  - ${err}`);
    }
  }

  if (report.warnings.length > 0) {
    console.warn(`Advertencias (${report.warnings.length}):`);
    for (const warn of report.warnings) {
      console.warn(`  - ${warn}`);
    }
  }

  if (!report.valid || !configCheck.valid) {
    console.error(`Validación fallida con ${report.errors.length} error(es) en site-content.json:`);
    for (const err of report.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const typedContent = rawContent as Parameters<typeof buildPublicMediaManifest>[0];
  const manifest = buildPublicMediaManifest(typedContent);

  console.log(
    `OK · Contenido público válido (schema v${report.schemaVersion}, ${manifest.entries.length} recursos multimedia, ${report.warnings.length} advertencia(s)).`
  );
}

main();
