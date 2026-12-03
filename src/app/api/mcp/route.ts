import crypto from 'node:crypto';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createPlateLogMcpServer } from '@/lib/mcp-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(req: Request): boolean {
  const expected = process.env.PLATELOG_MCP_TOKEN?.trim();
  if (!expected) return true;

  const authHeader = req.headers.get('authorization')?.trim() || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return false;
  }
  const provided = authHeader.slice(7).trim();
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function unauthorizedResponse(): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Unauthorized' },
      id: null,
    }),
    {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}

function methodNotAllowedResponse(): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Method not allowed (stateless MCP endpoint uses POST).',
      },
      id: null,
    }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json',
        Allow: 'POST',
      },
    }
  );
}

export async function POST(req: Request): Promise<Response> {
  if (!isAuthorized(req)) {
    return unauthorizedResponse();
  }

  const server = createPlateLogMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(req);
  } catch (err) {
    console.error('[PlateLog MCP] Request failed:', err);
    return new Response(
      JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

export async function GET(req: Request): Promise<Response> {
  if (!isAuthorized(req)) {
    return unauthorizedResponse();
  }
  return methodNotAllowedResponse();
}

export async function DELETE(req: Request): Promise<Response> {
  if (!isAuthorized(req)) {
    return unauthorizedResponse();
  }
  return methodNotAllowedResponse();
}
