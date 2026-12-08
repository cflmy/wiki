import { NextRequest, NextResponse } from 'next/server';
import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { docsRoute } from '@/lib/shared';

const { rewrite: rewriteDocs } = rewritePath(
  `${docsRoute}{/*path}`,
  `/llms.mdx${docsRoute}{/*path}.md`,
);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Files such as `/docs/page.md` are served by the Next.js rewrites.
  const result =
    isMarkdownPreferred(request) && !/\.(md|txt)$/.test(pathname) && rewriteDocs(pathname);

  const response = result
    ? NextResponse.rewrite(new URL(result, request.nextUrl))
    : NextResponse.next();
  response.headers.append('Vary', 'Accept');
  return response;
}

export const config = {
  matcher: ['/docs', '/docs/:path((?!.*\\.(?:md|txt)$).+)'],
};
