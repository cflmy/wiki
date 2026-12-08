import { createHash } from 'node:crypto';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

interface Doc {
  doc_id: string;
  title: string;
  url: string;
  markdown_url: string;
  raw_url: string;
  canonical_url: string;
  status: string;
  source: { sha256: string; commit: string; repository: string };
}

interface Manifest {
  snapshot_id: string;
  generated_at: string;
  docs: Doc[];
  projects: Array<{ id: string }>;
}

interface SiteReport {
  base: string;
  ok: boolean;
  snapshot_id?: string;
  checks: number;
  failures: string[];
  mcp_tools?: string[];
  canonical: 'primary' | 'alternate' | 'self';
}

const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const expectedSnapshot = process.argv
  .find((arg) => arg.startsWith('--expected-snapshot='))
  ?.split('=')[1];
const allowPreview = process.argv.includes('--allow-preview');
const selfCanonical = process.argv.includes('--self-canonical');
const siteOrigin =
  process.argv.find((arg) => arg.startsWith('--site-origin='))?.split('=')[1]?.replace(/\/$/, '') ??
  undefined;

if (args.length < 1) {
  console.error(
    'usage: pnpm verify:sites <baseUrl> [<baseUrl> ...] [--expected-snapshot=<id>] [--site-origin=<origin>] [--self-canonical] [--allow-preview]',
  );
  process.exit(2);
}

function absolute(base: string, path: string): string {
  return new URL(path, base.endsWith('/') ? base : `${base}/`).toString();
}

async function fetchText(
  url: string,
  init?: RequestInit,
): Promise<{ response: Response; body: string }> {
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
    ...init,
  });
  return { response, body: await response.text() };
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function canonicalOf(html: string): string | undefined {
  const match = /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i.exec(html);
  return match?.[1];
}

function isPrimary(base: string): boolean {
  return new URL(base).hostname === 'wiki.cflmy.com';
}

async function checkSite(base: string): Promise<SiteReport> {
  const expectedOrigin = siteOrigin ?? base.replace(/\/$/, '');
  const report: SiteReport = {
    base,
    ok: true,
    checks: 0,
    failures: [],
    canonical: selfCanonical ? 'self' : isPrimary(expectedOrigin) ? 'primary' : 'alternate',
  };
  const fail = (message: string) => {
    report.ok = false;
    report.failures.push(message);
  };

  const manifestResult = await fetchText(absolute(base, '/knowledge/manifest.json'));
  report.checks += 1;
  if (!manifestResult.response.ok) {
    fail(`manifest HTTP ${manifestResult.response.status}`);
    return report;
  }
  const manifest = JSON.parse(manifestResult.body) as Manifest;
  report.snapshot_id = manifest.snapshot_id;
  if (expectedSnapshot && manifest.snapshot_id !== expectedSnapshot) {
    fail(`snapshot ${manifest.snapshot_id} != expected ${expectedSnapshot}`);
  }
  if (!manifest.docs?.length) fail('manifest has no docs');

  const home = await fetchText(absolute(base, '/'));
  report.checks += 1;
  if (!home.response.ok) fail(`home HTTP ${home.response.status}`);
  if (!home.body.includes('CFLMY Wiki')) fail('home does not contain the site name');

  let checkedCanonical = 0;
  for (const doc of manifest.docs) {
    const htmlResult = await fetchText(absolute(base, doc.url));
    const mdResult = await fetchText(absolute(base, doc.markdown_url));
    const rawResponse = await fetch(absolute(base, doc.raw_url), {
      redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    });
    const raw = new Uint8Array(await rawResponse.arrayBuffer());
    report.checks += 3;

    if (!htmlResult.response.ok) fail(`${doc.url} HTTP ${htmlResult.response.status}`);
    if (!mdResult.response.ok) fail(`${doc.markdown_url} HTTP ${mdResult.response.status}`);
    if (!rawResponse.ok) fail(`${doc.raw_url} HTTP ${rawResponse.status}`);
    const mdType = mdResult.response.headers.get('content-type') ?? '';
    const rawType = rawResponse.headers.get('content-type') ?? '';
    if (mdResult.response.ok && !/text\/(markdown|plain)/.test(mdType)) {
      fail(`${doc.markdown_url} content-type ${mdType}`);
    }
    if (rawResponse.ok && !/text\/plain/.test(rawType)) {
      fail(`${doc.raw_url} content-type ${rawType}`);
    }

    if (htmlResult.response.ok) {
      const canonical = canonicalOf(htmlResult.body);
      if (!canonical) fail(`${doc.url} lacks canonical`);
      else {
        checkedCanonical += 1;
        const expectedCanonical = selfCanonical
          ? `${expectedOrigin}${doc.url}`
          : doc.canonical_url;
        if (canonical !== expectedCanonical) {
          fail(`${doc.url} canonical ${canonical} != ${expectedCanonical}`);
        }
      }
    }
    if (mdResult.response.ok) {
      if (!mdResult.body.includes(doc.doc_id)) fail(`${doc.markdown_url} lacks doc_id`);
      if (!mdResult.body.includes(manifest.snapshot_id)) {
        fail(`${doc.markdown_url} lacks snapshot_id`);
      }
    }
    if (rawResponse.ok && sha256(raw) !== doc.source.sha256) {
      fail(`${doc.raw_url} sha256 mismatch`);
    }
  }
  report.canonical = checkedCanonical === manifest.docs.length ? report.canonical : 'self';

  for (const path of ['/llms.txt', '/llms-full.txt']) {
    const result = await fetchText(absolute(base, path));
    report.checks += 1;
    if (!result.response.ok) fail(`${path} HTTP ${result.response.status}`);
    else if (!result.body.includes(manifest.snapshot_id)) fail(`${path} lacks snapshot_id`);
    else if (!result.body.includes(expectedOrigin)) fail(`${path} does not use this site`);
  }
  for (const project of manifest.projects) {
    for (const suffix of ['llms.txt', 'llms-full.txt']) {
      const path = `/docs/${project.id}/${suffix}`;
      const result = await fetchText(absolute(base, path));
      report.checks += 1;
      if (!result.response.ok) fail(`${path} HTTP ${result.response.status}`);
      else if (!result.body.includes(manifest.snapshot_id)) fail(`${path} lacks snapshot_id`);
      else if (!result.body.includes(expectedOrigin)) fail(`${path} does not use this site`);
    }
  }

  const sitemap = await fetchText(absolute(base, '/sitemap.xml'));
  const robots = await fetchText(absolute(base, '/robots.txt'));
  report.checks += 2;
  if (!sitemap.response.ok) fail(`sitemap HTTP ${sitemap.response.status}`);
  else if (!sitemap.body.includes(expectedOrigin)) fail('sitemap does not use this site');
  if (!robots.response.ok) fail(`robots HTTP ${robots.response.status}`);
  else if (!robots.body.includes(expectedOrigin)) fail('robots does not use this site');

  if (!allowPreview) {
    const previewLike = await fetchText(absolute(base, '/'), {
      headers: { 'User-Agent': 'cflmy-wiki-verifier' },
    });
    if (/noindex/i.test(previewLike.body) && !isPrimary(expectedOrigin)) {
      fail('site is noindex but preview mode was not allowed');
    }
  }

  const client = new Client({ name: 'cflmy-wiki-dual-verifier', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(absolute(base, '/api/mcp')));
  try {
    await client.connect(transport);
    const tools = await client.listTools();
    report.mcp_tools = tools.tools.map((tool) => tool.name).sort();
    if (report.mcp_tools.join(',') !== 'get_page,get_source,list_pages,search') {
      fail(`unexpected MCP tools: ${report.mcp_tools.join(',')}`);
    }

    const list = await client.callTool({
      name: 'list_pages',
      arguments: { project: 'marqdo', limit: 3 },
    });
    const listText = list.content.find((item) => item.type === 'text')?.text ?? '{}';
    const listJson = JSON.parse(listText) as { snapshot_id?: string; items?: unknown[] };
    report.checks += 2;
    if (listJson.snapshot_id !== manifest.snapshot_id) fail('MCP list_pages snapshot mismatch');
    if (!listJson.items?.length) fail('MCP list_pages returned no items');

    const search = await client.callTool({
      name: 'search',
      arguments: { query: 'CLI', limit: 3 },
    });
    const searchText = search.content.find((item) => item.type === 'text')?.text ?? '{}';
    const searchJson = JSON.parse(searchText) as { snapshot_id?: string; results?: unknown[] };
    report.checks += 2;
    if (searchJson.snapshot_id !== manifest.snapshot_id) fail('MCP search snapshot mismatch');
    if (!searchJson.results?.length) fail('MCP search returned no results');

    const first = manifest.docs.find((doc) => doc.doc_id === 'marqdo/cli/readme') ?? manifest.docs[0];
    const page = await client.callTool({
      name: 'get_page',
      arguments: { doc_id: first.doc_id },
    });
    const pageText = page.content.find((item) => item.type === 'text')?.text ?? '{}';
    const pageJson = JSON.parse(pageText) as { snapshot_id?: string; source?: { sha256?: string } };
    report.checks += 2;
    if (pageJson.snapshot_id !== manifest.snapshot_id) fail('MCP get_page snapshot mismatch');
    if (pageJson.source?.sha256 !== first.source.sha256) fail('MCP get_page source mismatch');

    const sourceResult = await client.callTool({
      name: 'get_source',
      arguments: { doc_id: first.doc_id },
    });
    const sourceText = sourceResult.content.find((item) => item.type === 'text')?.text ?? '{}';
    const sourceJson = JSON.parse(sourceText) as { snapshot_id?: string; sha256?: string };
    report.checks += 2;
    if (sourceJson.snapshot_id !== manifest.snapshot_id) fail('MCP get_source snapshot mismatch');
    if (sourceJson.sha256 !== first.source.sha256) fail('MCP get_source source mismatch');

    const missing = await client.callTool({
      name: 'get_page',
      arguments: { doc_id: 'marqdo/cli/does-not-exist' },
    });
    const missingText = missing.content.find((item) => item.type === 'text')?.text ?? '{}';
    const missingJson = JSON.parse(missingText) as { error?: { code?: string } };
    report.checks += 1;
    if (missingJson.error?.code !== 'wiki.document_not_found') {
      fail('MCP missing-doc diagnostic mismatch');
    }
  } catch (error) {
    fail(`MCP failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await client.close().catch(() => undefined);
  }

  return report;
}

const reports: SiteReport[] = [];
for (const base of args) {
  try {
    reports.push(await checkSite(base));
  } catch (error) {
    reports.push({
      base,
      ok: false,
      checks: 0,
      failures: [error instanceof Error ? error.message : String(error)],
      canonical: selfCanonical ? 'self' : isPrimary(siteOrigin ?? base) ? 'primary' : 'alternate',
    });
  }
}

const allOk = reports.every((report) => report.ok);
const sameSnapshot =
  reports.length > 1 && new Set(reports.map((report) => report.snapshot_id)).size === 1;
for (const report of reports) {
  console.log(`${report.ok ? 'PASS' : 'FAIL'} ${report.base}`);
  console.log(`  snapshot: ${report.snapshot_id ?? 'unknown'}`);
  console.log(`  checks: ${report.checks}`);
  console.log(`  canonical: ${report.canonical}`);
  if (report.mcp_tools) console.log(`  mcp tools: ${report.mcp_tools.join(', ')}`);
  for (const failure of report.failures.slice(0, 10)) console.log(`  - ${failure}`);
}

if (reports.length > 1) {
  console.log(
    `${allOk && sameSnapshot ? 'in_sync' : allOk ? 'application_verified_but_snapshot_differs' : 'degraded'}`,
  );
}

if (!allOk) process.exit(1);
if (expectedSnapshot && reports.some((report) => report.snapshot_id !== expectedSnapshot)) {
  process.exit(1);
}
if (reports.length > 1 && !sameSnapshot) {
  console.error('Both sites passed, but their snapshot_id values differ (lagging candidate).');
  process.exit(1);
}
