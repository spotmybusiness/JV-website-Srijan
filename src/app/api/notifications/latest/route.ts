import { NextResponse } from 'next/server';
import { getPublicNotices } from '@/lib/data/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { notices, source } = await getPublicNotices();

  const sortedNewestFirst = [...notices]
    .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
    .slice(0, 10)
    .map((item) => ({
      id: item.id,
      title: item.title_en,
      titleBn: item.title_bn,
      body: item.body_en,
      category: item.category,
      referenceNo: item.reference_no ?? null,
      publishedAt: item.published_at,
      url: `/notices?notice=${encodeURIComponent(item.id)}`,
    }));

  return NextResponse.json(
    {
      ok: true,
      source,
      serverTime: new Date().toISOString(),
      notices: sortedNewestFirst,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
