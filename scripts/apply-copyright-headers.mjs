/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MARKER = 'Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE)';

const JS_HEADER = [
  '/*',
  ' * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.',
  ' * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).',
  ' */',
].join('\n');

const HASH_HEADER = [
  '# Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.',
  '# Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).',
].join('\n');

const SQL_HEADER = [
  '-- Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.',
  '-- Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).',
].join('\n');

const TARGET_DIRS = ['app', 'features', 'widgets', 'shared', 'hooks', 'lib', 'tests', 'scripts', 'contracts', 'commercial'];
const TARGET_ROOT_FILES = [
  'next.config.ts',
  'eslint.config.mjs',
  'postcss.config.mjs',
  'firestore.rules',
  'public/sw.js',
];

const IGNORED_DIRS = new Set(['.git', 'node_modules', '.next', '.ip-backup', '.playwright-cli', 'dist']);

function collectFiles() {
  const results = [];

  for (const rel of TARGET_ROOT_FILES) {
    const abs = path.join(ROOT, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      results.push(abs);
    }
  }

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (/\.(ts|tsx|js|mjs|css|sql|graphql|ya?ml|rules)$/i.test(entry.name)) {
        results.push(abs);
      }
    }
  }

  for (const dirName of TARGET_DIRS) {
    walk(path.join(ROOT, dirName));
  }

  return Array.from(new Set(results)).sort();
}

function getHeaderForFile(filePath) {
  if (filePath.endsWith('.sql')) return SQL_HEADER;
  if (filePath.endsWith('.graphql') || filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
    return HASH_HEADER;
  }
  return JS_HEADER;
}

function applyHeader(filePath) {
  const original = fs.readFileSync(filePath, 'utf8');
  const headSlice = original.split('\n').slice(0, 14).join('\n');
  if (headSlice.includes(MARKER)) {
    return false;
  }

  const header = getHeaderForFile(filePath);
  const lines = original.split('\n');
  const firstLine = lines[0]?.trim() || '';

  let updated;
  if (
    firstLine.startsWith('#!') ||
    firstLine === "'use client';" ||
    firstLine === '"use client";' ||
    firstLine === "'use client'" ||
    firstLine === '"use client"' ||
    firstLine === "'use server';" ||
    firstLine === '"use server";' ||
    firstLine === "'use server'" ||
    firstLine === '"use server"'
  ) {
    updated = [lines[0], header, ...lines.slice(1)].join('\n');
  } else {
    updated = `${header}\n${original}`;
  }

  fs.writeFileSync(filePath, updated, 'utf8');
  return true;
}

const files = collectFiles();
let updatedCount = 0;
for (const file of files) {
  if (applyHeader(file)) {
    updatedCount += 1;
  }
}

console.log(`Processed ${files.length} source files; inserted copyright headers in ${updatedCount} file(s).`);
