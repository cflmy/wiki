import { syncSources } from './lib/sources';

const fromLock = process.argv.includes('--from-lock');

try {
  const docs = await syncSources({ fromLock });
  const commits = new Set(docs.map((doc) => doc.source.commit));
  console.log(
    `synced ${docs.length} documents from ${commits.size} pinned commit(s)` +
      (fromLock ? ' using the existing lock' : ''),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
