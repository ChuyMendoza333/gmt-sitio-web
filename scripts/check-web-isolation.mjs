import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('dist');
const forbidden = [
  '@gmt/studio', 'gmt-studio-admin-backup', 'gmt_studio_editorial_draft_v1',
  'gmt_studio_local_config_v1', 'gmt_studio_requests_v1',
  'gmt_admin_quotes_dev_v1', 'gmt_quote_numbering_dev_v1',
  'gmt_studio_quote_revisions_v1', 'BackupsMigrationPage',
  'EditorialPublishPage', 'QuoteAdminManager', '/respaldos', '/publicacion',
];
const extensions = new Set(['.js', '.html', '.css', '.json', '.xml', '.txt']);
const findings = [];
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await scan(file);
    else if (entry.isFile() && extensions.has(path.extname(entry.name))) {
      const content = await readFile(file, 'utf8');
      for (const marker of forbidden) if (content.includes(marker)) findings.push(`${path.relative(root, file)}: ${marker}`);
    }
  }
}
await scan(root);
if (findings.length) {
  console.error('Referencias administrativas detectadas:\n' + findings.join('\n'));
  process.exitCode = 1;
} else console.log('Sin referencias administrativas conocidas en archivos de texto de dist.');
