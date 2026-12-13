import path from 'node:path';
import { getSlugs } from 'fumadocs-core/source';
import { replaceSource } from 'fumadocs-core/mdx-plugins/stringifier';
import { defineConfig } from 'fumadocs-mdx/config';
import { toMarkdown } from 'mdast-util-to-markdown';
import type { Nodes, Root } from 'mdast';
import type { Plugin } from 'unified';
import { asMarkdownPath } from './lib/document-path';
import { PRIMARY_SITE_URL } from './lib/site';

const remarkMarqdoPages: Plugin<[], Root> = () => (tree, file) => {
  const localPath = path.relative(path.resolve('content/local'), path.resolve(file.path));
  if (localPath.startsWith('..') || !/\.mq\.md$/i.test(localPath)) return;
  const directory = path.posix.dirname(localPath.split(path.sep).join('/'));

  const title = tree.children[0];
  const frontmatter = file.data.frontmatter;
  if (
    frontmatter && typeof frontmatter === 'object' &&
    'title' in frontmatter && typeof frontmatter.title === 'string' &&
    title?.type === 'heading' &&
    title.depth === 1 &&
    title.children.length === 1 &&
    title.children[0].type === 'text' &&
    title.children[0].value === `@knowledge ${frontmatter.title}`
  ) {
    replaceSource(file, title, '');
    tree.children.shift();
  }

  function visit(node: Nodes) {
    if (node.type === 'link') {
      if (node.url.startsWith(`${PRIMARY_SITE_URL}/docs/`)) {
        const [url, fragment = ''] = node.url.slice(PRIMARY_SITE_URL.length).split('#', 2);
        const anchor = fragment ? `#${fragment}` : '';
        node.url = `${url}${anchor}`;
        replaceSource(file, node, toMarkdown({ ...node, url: `${url}.md${anchor}` }).trim(), 'markdown');
        return;
      }
      const match = /^((?:[a-z0-9._-]+\/)*[a-z0-9._-]+\.mq\.md)(#.*)?$/i.exec(node.url);
      if (!match) return;
      const [, target, fragment = ''] = match;
      const relative = path.posix.join(directory, target);
      if (relative.startsWith('../')) return;
      const url = `/docs/${getSlugs(asMarkdownPath(relative)).join('/')}`;
      node.url = `${url}${fragment}`;
      replaceSource(file, node, toMarkdown({ ...node, url: `${url}.md${fragment}` }).trim(), 'markdown');
    } else if ('children' in node) {
      node.children.forEach(visit);
    }
  }
  visit(tree);
};

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [remarkMarqdoPages],
    rehypeCodeOptions: {
      // External docs may use language names not bundled with Shiki. Render
      // them as plain text instead of failing the whole build.
      fallbackLanguage: 'plaintext',
    },
  },
});
