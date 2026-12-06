import {
  exchangeOAuthToken,
  oauthPreflightResponse,
} from '@/lib/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(request: Request): Promise<Response> {
  return exchangeOAuthToken(request);
}

export function OPTIONS(): Response {
  return oauthPreflightResponse();
}
