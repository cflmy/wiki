import { describe, expect, it } from 'vitest';
import { getAllDocsForTest } from './helpers';

describe('snapshot', () => {
  it('has unique doc ids, URLs and raw URLs', () => {
    const docs = getAllDocsForTest();
    expect(docs.length).toBeGreaterThan(0);
    expect(new Set(docs.map((doc) => doc.doc_id)).size).toBe(docs.length);
    expect(new Set(docs.map((doc) => doc.url)).size).toBe(docs.length);
    expect(new Set(docs.map((doc) => doc.raw_url)).size).toBe(docs.length);
  });

  it('keeps title, status and provenance on every doc', () => {
    for (const doc of getAllDocsForTest()) {
      expect(doc.title.length).toBeGreaterThan(0);
      expect(['current', 'reference', 'experimental', 'proposed', 'historical', 'superseded']).toContain(
        doc.status,
      );
      expect(doc.source.repository).toMatch(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
      expect(doc.source.commit).toMatch(/^([0-9a-f]{40}|local)$/);
      expect(doc.source.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});
