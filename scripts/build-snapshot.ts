import { buildSnapshot } from './lib/snapshot';

try {
  const snapshot = await buildSnapshot();
  console.log(
    `snapshot ${snapshot.snapshot_id.slice(0, 16)}… with ${snapshot.docs.length} documents`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
