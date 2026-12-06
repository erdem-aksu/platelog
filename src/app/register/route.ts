import {
  oauthPreflightResponse,
  registerOAuthClient,
} from '@/lib/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(request: Request): Promise<Response> {
  return registerOAuthClient(request);
}

export function OPTIONS(): Response {
  return oauthPreflightResponse();
}
