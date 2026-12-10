import { faviconResponse } from '@/lib/favicon.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    return faviconResponse('png');
}
