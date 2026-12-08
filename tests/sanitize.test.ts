import { describe, expect, it } from 'vitest';
import { sanitizeExternalMarkdown, buildFrontmatter } from '../scripts/lib/markdown';

const docIdByPath = new Map([
  ['docs/other.md', 'demo/other'],
  ['README.md', 'demo/readme'],
]);

describe('external Markdown sanitizer', () => {
  it('removes executable MDX constructs and keeps code blocks literal', () => {
    const input = `# Title

import { secret } from './secret.js';

export const x = 1;

<Callout>raw html</Callout>

Inline {expression} and <script>alert(1)</script>.

\`\`\`ts
const value = { x: 1 };
import thing from 'thing';
\`\`\`

[ok](https://example.com) [bad](javascript:alert(1))
`;

    const result = sanitizeExternalMarkdown({
      raw: input,
      repository: 'cflmy/demo',
      commit: 'a'.repeat(40),
      sourcePath: 'README.md',
      docIdByPath,
    });

    expect(result.title).toBe('Title');
    expect(result.markdown).toContain('&#105;mport');
    expect(result.markdown).toContain('&#101;xport');
    expect(result.markdown).not.toContain('\nimport { secret }');
    expect(result.markdown).not.toContain('\nexport const x');
    expect(result.markdown).not.toContain('<Callout>');
    expect(result.markdown).not.toContain('<script>');
    expect(result.markdown).toContain('&lt;Callout>');
    expect(result.markdown).toContain('const value = { x: 1 };');
    expect(result.markdown).toContain("import thing from 'thing';");
    expect(result.markdown).not.toContain('javascript:');
    expect(result.markdown).toMatch(/&#123;expression&#125;|\\{expression\\}/);
  });

  it('drops remote images and rewrites relative doc links', () => {
    const input = `![diagram](https://evil.example/x.png)

[other](docs/other.md) [missing](docs/missing.md)
`;
    const result = sanitizeExternalMarkdown({
      raw: input,
      repository: 'cflmy/demo',
      commit: 'b'.repeat(40),
      sourcePath: 'README.md',
      docIdByPath,
    });

    expect(result.markdown).not.toContain('evil.example');
    expect(result.markdown).toContain('/docs/demo/other');
    expect(result.markdown).toContain(
      'https://github.com/cflmy/demo/blob/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/docs/missing.md',
    );
  });

  it('is deterministic', () => {
    const input = '# A\n\nText with < and { chars.\n';
    const options = {
      raw: input,
      repository: 'cflmy/demo',
      commit: 'c'.repeat(40),
      sourcePath: 'README.md',
      docIdByPath,
    };
    expect(sanitizeExternalMarkdown(options)).toEqual(sanitizeExternalMarkdown(options));
  });

  it('builds YAML frontmatter with quoted values', () => {
    const frontmatter = buildFrontmatter({
      title: 'A "quoted" title',
      doc_id: 'demo/readme',
    });
    expect(frontmatter).toContain('title: "A \\"quoted\\" title"');
    expect(frontmatter.endsWith('---\n')).toBe(true);
  });
});
