import { readFile } from 'node:fs/promises';

const report = JSON.parse(await readFile(new URL('../coverage/coverage-final.json', import.meta.url), 'utf8'));
let failed = false;
for (const [file, coverage] of Object.entries(report)) {
  const missing = Object.entries(coverage.s).filter(([, hits]) => hits === 0).map(([id]) => coverage.statementMap[id]?.start.line).filter(Boolean);
  if (missing.length) {
    failed = true;
    console.log(`${file}: ${[...new Set(missing)].sort((a, b) => a - b).join(', ')}`);
  }
}
if (!failed) console.log('No uncovered statements.');
