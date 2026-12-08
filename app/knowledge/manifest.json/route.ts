import { getPublicManifest, manifest } from '@/lib/snapshot';
import { isIndexable } from '@/lib/shared';

export const dynamic = 'force-static';
export const revalidate = false;

export function GET() {
  return Response.json(getPublicManifest(), {
    headers: {
      'Cache-Control': 'public, max-age=300, must-revalidate',
      'X-Wiki-Snapshot-Id': manifest.snapshot_id,
      ...(!isIndexable && { 'X-Robots-Tag': 'noindex' }),
    },
  });
}
