import { createMcpHandler } from 'mcp-handler';
import { registerWikiTools } from '@/lib/mcp';
import { guardMcpRequest } from '@/lib/mcp-security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const handler = createMcpHandler(
  (server) => {
    registerWikiTools(server);
  },
  {
    serverInfo: {
      name: 'cflmy-wiki',
      version: '0.1.0',
    },
    maxSubscriptions: 0,
    verboseLogs: false,
  },
);

export async function POST(request: Request) {
  return guardMcpRequest(request, handler);
}

export async function GET(request: Request) {
  return guardMcpRequest(request, handler);
}

export async function DELETE(request: Request) {
  return guardMcpRequest(request, handler);
}

export async function OPTIONS(request: Request) {
  return guardMcpRequest(request, handler);
}
