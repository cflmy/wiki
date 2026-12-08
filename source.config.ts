import { defineConfig } from 'fumadocs-mdx/config';

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      // External docs may use language names not bundled with Shiki. Render
      // them as plain text instead of failing the whole build.
      fallbackLanguage: 'plaintext',
    },
  },
});
