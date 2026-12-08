import { siteUrl } from '@/lib/shared';

const MAX_BODY_BYTES = 64 * 1024;

function allowedOrigins(): Set<string> {
  const configured = (process.env.MCP_ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return new Set([
    siteUrl,
    'https://wiki.cflmy.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...configured,
  ]);
}

function jsonError(status: number, code: string, message: string, reason: string): Response {
  return Response.json(
    { error: { code, message, reason } },
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

async function readBoundedBody(request: Request): Promise<ArrayBuffer | null> {
  if (!request.body) return new ArrayBuffer(0);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const body = new ArrayBuffer(total);
  const view = new Uint8Array(body);
  let offset = 0;
  for (const chunk of chunks) {
    view.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function hasBody(method: string): boolean {
  return method !== 'GET' && method !== 'HEAD' && method !== 'DELETE' && method !== 'OPTIONS';
}

export async function guardMcpRequest(
  request: Request,
  handler: (request: Request) => Promise<Response>,
): Promise<Response> {
  if (process.env.WIKI_MCP_ENABLED === 'false') {
    return jsonError(
      503,
      'wiki.source_unavailable',
      'The MCP endpoint is temporarily disabled.',
      'Static HTML, Markdown and LLMS remain available. Retry after the operator re-enables MCP.',
    );
  }

  const origins = allowedOrigins();
  const origin = request.headers.get('origin');

  if (origin && !origins.has(origin)) {
    return jsonError(
      403,
      'wiki.source_denied',
      'Origin is not allowed.',
      `Origin \`${origin}\` is not in MCP_ALLOWED_ORIGINS. Non-browser clients may omit Origin.`,
    );
  }

  const corsHeaders: Record<string, string> = {
    Vary: 'Origin',
  };
  if (origin && origins.has(origin)) {
    corsHeaders['Access-Control-Allow-Origin'] = origin;
    corsHeaders['Access-Control-Expose-Headers'] = 'Mcp-Session-Id, MCP-Protocol-Version';
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers':
          'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
        'Access-Control-Max-Age': '600',
        'Cache-Control': 'no-store',
      },
    });
  }

  let nextRequest = request;
  if (hasBody(request.method)) {
    const declaredLength = Number(request.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return jsonError(
        413,
        'wiki.response_limit',
        'Request body is too large.',
        `The declared body is ${declaredLength} bytes; the limit is ${MAX_BODY_BYTES} bytes.`,
      );
    }

    let body: ArrayBuffer | null;
    try {
      body = await readBoundedBody(request);
    } catch {
      return jsonError(
        400,
        'wiki.invalid_argument',
        'Request body could not be read.',
        'Retry with a complete JSON-RPC request under 64 KiB.',
      );
    }
    if (body === null) {
      return jsonError(
        413,
        'wiki.response_limit',
        'Request body is too large.',
        `The body exceeds the ${MAX_BODY_BYTES} byte limit.`,
      );
    }

    nextRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: body.byteLength ? new Blob([body]) : undefined,
      redirect: 'manual',
    });
  }

  let response: Response;
  try {
    response = await handler(nextRequest);
  } catch (error) {
    return jsonError(
      500,
      'wiki.search_failed',
      'MCP handler failed.',
      error instanceof Error ? error.message : String(error),
    );
  }

  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Robots-Tag', 'noindex');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
