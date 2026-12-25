import fs from 'node:fs/promises';
import path from 'node:path';
import { upsertHints, type WordHintInput } from '../src/server/db/hints-dao.js';

async function main() {
  const seedPath = path.resolve(process.cwd(), 'data/hints-seed.json');
  const raw = await fs.readFile(seedPath, 'utf-8');
  const hints = JSON.parse(raw) as WordHintInput[];

  const count = await upsertHints(hints);
  console.log(`Seeded ${count} word hints into Neon Postgres.`);
}

main().catch((err) => {
  console.error('Failed to seed hints:', err);
  process.exit(1);
});
