import { NextResponse } from 'next/server';

export interface BanglarShikshaSearchVideo {
  id: string;
  youtubeId: string;
  title: string;
  classLabel: string;
  subject: string;
  channelName: string;
  duration?: string;
  views?: string;
  published?: string;
  summary: string;
}

const CHANNEL_SEARCH_BASE = 'https://www.youtube.com/@banglarshikshaonline/search';

function extractClassLabel(title: string): string {
  const enMatch = title.match(/\bClass\s*[-:]*\s*(XII|XI|X|IX|VIII|VII|VI|V|12|11|10|9|8|7|6|5)\b/i);
  if (enMatch) {
    return `Class ${enMatch[1].toUpperCase()}`;
  }
  const bnMatch = title.match(/(পঞ্চম|ষষ্ঠ|সপ্তম|অষ্টম|নবম|দশম|একাদশ|দ্বাদশ)\s*শ্রেণি/);
  if (bnMatch) {
    return `${bnMatch[1]} শ্রেণি`;
  }
  return 'Online Class';
}

function extractSubject(title: string): string {
  const subMatch = title.match(/Subject\s*[-:]*\s*([A-Za-z &]+)/i);
  if (subMatch?.[1]) {
    return subMatch[1].trim().split(/[-–,|]/)[0].trim().slice(0, 28) || 'Lesson';
  }
  const bnSubMatch = title.match(/বিষয়\s*[ঃ:]?\s*([^\s,।|:-]+)/);
  if (bnSubMatch?.[1]) {
    return bnSubMatch[1].trim().slice(0, 28);
  }
  const keywords = [
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'English',
    'Bengali',
    'History',
    'Geography',
    'Science',
    'Computer',
    'Philosophy',
    'Economics',
    'বাংলা',
    'ভূগোল',
    'ইতিহাস',
    'গণিত',
    'বিজ্ঞান',
  ];
  for (const kw of keywords) {
    if (title.toLowerCase().includes(kw.toLowerCase())) {
      return kw;
    }
  }
  return 'Online Class';
}

interface RawVideoRenderer {
  videoId?: string;
  title?: { runs?: { text?: string }[]; simpleText?: string };
  lengthText?: { simpleText?: string };
  shortViewCountText?: { simpleText?: string };
  viewCountText?: { simpleText?: string };
  publishedTimeText?: { simpleText?: string };
  descriptionSnippet?: { runs?: { text?: string }[] };
}

function collectYouTubeVideos(root: unknown): BanglarShikshaSearchVideo[] {
  const seen = new Set<string>();
  const results: BanglarShikshaSearchVideo[] = [];

  function walk(node: unknown) {
    if (!node || typeof node !== 'object' || results.length >= 12) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }

    const record = node as Record<string, unknown>;
    const vr = record.videoRenderer as RawVideoRenderer | undefined;
    if (vr && typeof vr.videoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(vr.videoId)) {
      if (!seen.has(vr.videoId)) {
        seen.add(vr.videoId);
        const title =
          vr.title?.runs?.map((r) => r.text ?? '').join('') ||
          vr.title?.simpleText ||
          'Banglar Shiksha Online Class';
        const snippet =
          vr.descriptionSnippet?.runs?.map((r) => r.text ?? '').join('') ||
          `Recorded class lecture streamed from the official পশ্চিমবঙ্গ শিক্ষা (@banglarshikshaonline) YouTube channel.`;

        results.push({
          id: `bs-yt-${vr.videoId}`,
          youtubeId: vr.videoId,
          title,
          classLabel: extractClassLabel(title),
          subject: extractSubject(title),
          channelName: 'পশ্চিমবঙ্গ শিক্ষা • Banglar Shiksha Online',
          duration: vr.lengthText?.simpleText,
          views: vr.shortViewCountText?.simpleText || vr.viewCountText?.simpleText,
          published: vr.publishedTimeText?.simpleText,
          summary: snippet,
        });
      }
      return;
    }

    for (const key of Object.keys(record)) {
      walk(record[key]);
    }
  }

  walk(root);
  return results;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = (searchParams.get('q') ?? '').trim().slice(0, 80);

  if (!rawQuery) {
    return NextResponse.json({
      ok: true,
      query: '',
      source: 'default',
      videos: [],
    });
  }

  try {
    const targetUrl = `${CHANNEL_SEARCH_BASE}?query=${encodeURIComponent(rawQuery)}`;
    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
      },
      signal: AbortSignal.timeout(7000),
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        query: rawQuery,
        source: 'fallback',
        videos: [],
      });
    }

    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match?.[1]) {
      return NextResponse.json({
        ok: true,
        query: rawQuery,
        source: 'fallback',
        videos: [],
      });
    }

    const parsed = JSON.parse(match[1]) as unknown;
    const videos = collectYouTubeVideos(parsed);

    return NextResponse.json({
      ok: true,
      query: rawQuery,
      source: 'youtube-live',
      videos,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      query: rawQuery,
      source: 'fallback',
      videos: [],
    });
  }
}
