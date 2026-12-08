import { serveWikiText } from '@/lib/wiki-text';

export const revalidate = false;

export function GET() {
  return serveWikiText('/llms-full.txt');
}
