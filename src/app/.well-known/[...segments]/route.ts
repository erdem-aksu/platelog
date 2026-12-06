import {
  oauthMetadataResponse,
  oauthPreflightResponse,
  protectedResourceMetadataResponse,
} from '@/lib/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ segments: string[] }> };

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const { segments } = await context.params;
  const path = segments.join('/');
  if (path === 'oauth-authorization-server') {
    return oauthMetadataResponse();
  }
  if (
    path === 'oauth-protected-resource' ||
    path === 'oauth-protected-resource/api/mcp'
  ) {
    return protectedResourceMetadataResponse();
  }
  return new Response('Not found', { status: 404 });
}

export function OPTIONS(): Response {
  return oauthPreflightResponse();
}
