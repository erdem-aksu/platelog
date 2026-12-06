import { authorizeOAuthClient } from '@/lib/oauth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(request: Request): Promise<Response> {
  return authorizeOAuthClient(request);
}

export function POST(request: Request): Promise<Response> {
  return authorizeOAuthClient(request);
}
