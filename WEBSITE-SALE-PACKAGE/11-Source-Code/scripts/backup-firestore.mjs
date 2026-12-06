/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_COLLECTIONS = ['settings', 'menu_items', 'dining_tables', 'rooms', 'offers', 'content'];

function readFirebaseConfig() {
  const cfgPath = path.join(ROOT, 'firebase-applet-config.json');
  const raw = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : {};
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || raw.projectId || '',
    databaseId: process.env.FIRESTORE_DATABASE_ID || process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID || raw.firestoreDatabaseId || '(default)',
    apiKey: process.env.FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY || raw.apiKey || '',
  };
}

async function run() {
  const dryRun = process.argv.includes('--dry-run');
  const outArgIndex = process.argv.indexOf('--out');
  const outBase =
    outArgIndex !== -1 && process.argv[outArgIndex + 1]
      ? path.resolve(ROOT, process.argv[outArgIndex + 1])
      : path.join(ROOT, '.backups', `snapshot-${new Date().toISOString().replace(/[:.]/g, '-')}`);

  const cfg = readFirebaseConfig();
  if (!cfg.projectId || cfg.projectId === 'your-firebase-project-id' || cfg.projectId === 'remixed-project-id') {
    console.log('Backup dry summary: No configured Firebase projectId detected (placeholder active).');
    if (dryRun) return;
    process.exitCode = 1;
    return;
  }

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          projectId: cfg.projectId,
          databaseId: cfg.databaseId,
          collections: PUBLIC_COLLECTIONS,
          targetDirectory: path.relative(ROOT, outBase),
        },
        null,
        2
      )
    );
    return;
  }

  fs.mkdirSync(outBase, { recursive: true });
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.databaseId)}/documents`;

  const summary = {};
  for (const col of PUBLIC_COLLECTIONS) {
    const url = `${baseUrl}/${col}?pageSize=200${cfg.apiKey ? `&key=${encodeURIComponent(cfg.apiKey)}` : ''}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      summary[col] = { status: res.status, count: 0 };
      continue;
    }
    const payload = await res.json();
    const docs = payload.documents || [];
    summary[col] = { status: 200, count: docs.length };
    fs.writeFileSync(path.join(outBase, `${col}.json`), JSON.stringify(docs, null, 2) + '\n', 'utf8');
  }

  fs.writeFileSync(
    path.join(outBase, 'manifest.json'),
    JSON.stringify({ exportedAt: new Date().toISOString(), projectId: cfg.projectId, databaseId: cfg.databaseId, summary }, null, 2) + '\n',
    'utf8'
  );
  console.log(`Firestore public catalog backup completed at ${path.relative(ROOT, outBase)}`);
}

run().catch((err) => {
  console.error('Backup failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
