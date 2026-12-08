import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import manifest from '../data/snapshot/manifest.json';

const url = process.argv[2] ?? 'http://127.0.0.1:3000/api/mcp';
const expectedTools = ['get_page', 'get_source', 'list_pages', 'search'];

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

function parseToolText(result: { content?: Array<{ type: string; text?: string }> }): unknown {
  const text = result.content?.find((item) => item.type === 'text')?.text;
  if (!text) fail('tool returned no text content');
  try {
    return JSON.parse(text);
  } catch {
    fail(`tool returned non-JSON text: ${text.slice(0, 200)}`);
  }
}

const client = new Client({ name: 'cflmy-wiki-verifier', version: '1.0.0' });
const transport = new StreamableHTTPClientTransport(new URL(url));

try {
  await client.connect(transport);

  const listed = await client.listTools();
  const names = listed.tools.map((tool) => tool.name).sort();
  if (JSON.stringify(names) !== JSON.stringify(expectedTools)) {
    fail(`unexpected tools: ${names.join(', ')}`);
  }
  for (const tool of listed.tools) {
    if (tool.annotations?.readOnlyHint !== true) {
      fail(`tool ${tool.name} is not marked readOnlyHint`);
    }
  }

  const pages = parseToolText(
    await client.callTool({ name: 'list_pages', arguments: { project: 'marqdo', limit: 3 } }),
  ) as { snapshot_id: string; items: Array<{ doc_id: string; status: string }> };
  if (pages.snapshot_id !== manifest.snapshot_id) fail('list_pages snapshot mismatch');
  if (pages.items.length === 0) fail('list_pages returned no documents');

  const search = parseToolText(
    await client.callTool({ name: 'search', arguments: { query: 'CLI', limit: 3 } }),
  ) as { snapshot_id: string; results: unknown[] };
  if (search.snapshot_id !== manifest.snapshot_id) fail('search snapshot mismatch');
  if (search.results.length === 0) fail('search returned no results for CLI');

  const docId = 'marqdo/cli/readme';
  const page = parseToolText(
    await client.callTool({ name: 'get_page', arguments: { doc_id: docId } }),
  ) as {
    snapshot_id: string;
    doc_id: string;
    markdown: string;
    complete: boolean;
    source: { repository: string; commit: string; sha256: string };
  };
  if (page.snapshot_id !== manifest.snapshot_id) fail('get_page snapshot mismatch');
  if (page.doc_id !== docId) fail('get_page doc_id mismatch');
  if (!page.markdown.includes('Marqdo')) fail('get_page content is not the expected document');
  if (page.source.commit.length !== 40) fail('get_page source commit is not pinned');

  const source = parseToolText(
    await client.callTool({ name: 'get_source', arguments: { doc_id: docId } }),
  ) as { sha256: string; commit: string };
  if (source.sha256 !== page.source.sha256) fail('get_source sha256 mismatch');
  if (source.commit !== page.source.commit) fail('get_source commit mismatch');

  const missing = await client.callTool({
    name: 'get_page',
    arguments: { doc_id: 'marqdo/cli/does-not-exist' },
  });
  const missingPayload = parseToolText(missing) as { error?: { code?: string } };
  if (missingPayload.error?.code !== 'wiki.document_not_found') {
    fail('missing document did not return wiki.document_not_found');
  }

  const badOrigin = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Origin: 'https://evil.example',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
  if (badOrigin.status !== 403) fail(`bad Origin was not rejected (got ${badOrigin.status})`);

  console.log(`PASS: ${url}`);
  console.log(`  snapshot: ${manifest.snapshot_id}`);
  console.log(`  tools: ${names.join(', ')}`);
  console.log(`  docs: ${manifest.docs.length}`);
} catch (error) {
  console.error(error);
  fail(error instanceof Error ? error.message : String(error));
} finally {
  await client.close().catch(() => undefined);
}
