import matter from 'gray-matter';
import path from 'node:path';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { toMarkdown } from 'mdast-util-to-markdown';
import { gfmToMarkdown } from 'mdast-util-gfm';
import { unified } from 'unified';
import type { Root } from 'mdast';

export interface SanitizeInput {
  raw: string;
  repository: string;
  commit: string;
  /** Repository-relative path, POSIX separators. */
  sourcePath: string;
  /** Resolve a repository-relative link target to an imported doc id. */
  docIdByPath: ReadonlyMap<string, string>;
}

export interface SanitizedDoc {
  title: string;
  description: string;
  markdown: string;
}

const safeProtocols = new Set(['http:', 'https:', 'mailto:']);

function isSafeUrl(url: string): boolean {
  if (url.startsWith('#') || url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return safeProtocols.has(parsed.protocol);
  } catch {
    return true;
  }
}

function escapeMdxText(value: string): string {
  // HTML entities are inert in MDX text and render as the original characters.
  return value
    .replace(/\\([{}<])/g, '$1')
    .replace(/[{}<]/g, (char) => {
      if (char === '<') return '&lt;';
      if (char === '{') return '&#123;';
      return '&#125;';
    });
}

function textOf(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const value = node as { value?: unknown; children?: unknown[]; alt?: unknown };
  if (typeof value.value === 'string') return value.value;
  if (typeof value.alt === 'string') return value.alt;
  if (Array.isArray(value.children)) return value.children.map(textOf).join('');
  return '';
}

function resolveLink(
  url: string,
  sourcePath: string,
  repository: string,
  commit: string,
  docIdByPath: ReadonlyMap<string, string>,
): string {
  if (!url || isSafeUrl(url) === false) return url;
  if (
    url.startsWith('#') ||
    url.startsWith('/') ||
    /^[a-z][a-z0-9+.-]*:/i.test(url)
  ) {
    return url;
  }

  const [target, hash = ''] = url.split('#');
  if (!target) return url;

  const baseDir = path.posix.dirname(sourcePath);
  const candidates = [
    path.posix.normalize(path.posix.join(baseDir, target)),
    path.posix.normalize(path.posix.join(baseDir, `${target}.md`)),
    path.posix.normalize(path.posix.join(baseDir, target, 'README.md')),
  ];

  for (const candidate of candidates) {
    const docId = docIdByPath.get(candidate);
    if (docId) return `/docs/${docId}${hash ? `#${hash}` : ''}`;
  }

  const repoUrl = `https://github.com/${repository}/blob/${commit}/${candidates[0]}`;
  return `${repoUrl}${hash ? `#${hash}` : ''}`;
}

function sanitizeTree(
  tree: Root,
  input: SanitizeInput,
): { tree: Root; titleFromHeading: string; firstParagraph: string } {
  let titleFromHeading = '';
  let firstParagraph = '';

  const walk = (node: any, parent: any) => {
    if (!node || typeof node !== 'object') return;

    if (node.type === 'heading' && node.depth === 1 && !titleFromHeading) {
      titleFromHeading = textOf(node).trim();
      // The docs layout renders the frontmatter title separately; keep the
      // page body free of a duplicate H1.
      if (parent && Array.isArray(parent.children)) {
        parent.children.splice(parent.children.indexOf(node), 1);
      }
      return;
    }
    if (node.type === 'paragraph' && !firstParagraph) {
      const value = textOf(node).trim();
      if (value) firstParagraph = value;
    }

    if (
      node.type === 'mdxjsEsm' ||
      node.type === 'mdxFlowExpression' ||
      node.type === 'mdxTextExpression' ||
      node.type === 'mdxJsxFlowElement' ||
      node.type === 'mdxJsxTextElement' ||
      node.type === 'yaml'
    ) {
      if (parent && Array.isArray(parent.children)) {
        parent.children.splice(parent.children.indexOf(node), 1);
      }
      return;
    }

    if (node.type === 'html') {
      node.type = 'text';
      node.value = escapeMdxText(node.value ?? '');
      delete node.children;
      return;
    }

    if (node.type === 'image') {
      const alt = typeof node.alt === 'string' ? node.alt.trim() : '';
      node.type = 'text';
      node.value = alt ? `[图片已省略：${alt}]` : '[图片已省略]';
      delete node.children;
      delete node.url;
      return;
    }

    if (node.type === 'link' || node.type === 'definition') {
      if (typeof node.url === 'string') {
        node.url = resolveLink(
          node.url,
          input.sourcePath,
          input.repository,
          input.commit,
          input.docIdByPath,
        );
        if (!isSafeUrl(node.url)) {
          if (parent && Array.isArray(parent.children)) {
            const index = parent.children.indexOf(node);
            if (node.type === 'link' && Array.isArray(node.children)) {
              parent.children.splice(index, 1, ...node.children);
            } else {
              parent.children.splice(index, 1);
            }
          }
          return;
        }
      }
    }

    if (node.type === 'text') {
      node.value = escapeMdxText(node.value ?? '');
      return;
    }

    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child, node);
    }
  };

  walk(tree, undefined);
  return { tree, titleFromHeading, firstParagraph };
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

/**
 * Parse external Markdown as data, remove executable MDX constructs, rewrite
 * relative links to public docs/source URLs, and emit a trusted MDX page.
 *
 * This is intentionally not a regex-based `import` stripper: it runs on a
 * Markdown AST and preserves code blocks verbatim.
 */
export function sanitizeExternalMarkdown(input: SanitizeInput): SanitizedDoc {
  const parsed = matter(input.raw);
  const data = parsed.data as Record<string, unknown>;
  const processor = unified().use(remarkParse).use(remarkGfm);
  const tree = processor.parse(parsed.content) as Root;
  const { titleFromHeading, firstParagraph } = sanitizeTree(tree, input);

  const title =
    (typeof data.title === 'string' && data.title.trim()) ||
    titleFromHeading ||
    path.posix.basename(input.sourcePath, path.posix.extname(input.sourcePath)) ||
    input.sourcePath;

  const descriptionValue =
    (typeof data.description === 'string' && data.description.trim()) || firstParagraph;
  const description = descriptionValue.replace(/\s+/g, ' ').slice(0, 240);

  const body = toMarkdown(tree, {
    bullet: '-',
    fences: true,
    resourceLink: true,
    extensions: [gfmToMarkdown()],
  });

  return {
    title: title.replace(/\s+/g, ' ').trim(),
    description,
    markdown: restoreMdxEntities(neutralizeMdxEsm(body)).trim() + '\n',
  };
}

function restoreMdxEntities(markdown: string): string {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line.replace(/\\&(lt|#123|#125);/g, '&$1;');
    })
    .join('\n');
}

function neutralizeMdxEsm(markdown: string): string {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      if (/^import\b/.test(line)) return `&#105;${line.slice(1)}`;
      if (/^export\b/.test(line)) return `&#101;${line.slice(1)}`;
      return line;
    })
    .join('\n');
}

export function buildFrontmatter(fields: Record<string, string | undefined>): string {
  const lines = ['---'];
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) lines.push(`${key}: ${yamlString(value)}`);
  }
  lines.push('---', '');
  return lines.join('\n');
}
