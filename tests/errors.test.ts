import { expect, test } from 'vitest';
import { WikiError, toolError } from '@/lib/errors';

test('stable error codes are preserved in tool error results', () => {
  const result = toolError(
    new WikiError('wiki.document_not_found', 'Document not found.', 'missing', 'call list_pages'),
    'snapshot-test',
  );
  const payload = JSON.parse(result.content[0].text) as {
    error: { code: string; suggestion: string; snapshot_id: string; request_id: string };
  };
  expect(result.isError).toBe(true);
  expect(payload.error.code).toBe('wiki.document_not_found');
  expect(payload.error.suggestion).toBe('call list_pages');
  expect(payload.error.snapshot_id).toBe('snapshot-test');
  expect(payload.error.request_id).toMatch(/^[0-9a-f-]{36}$/);
});
