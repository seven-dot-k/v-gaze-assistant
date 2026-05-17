import type { SearchResultCard } from '@/lib/types/search-result';

function stableId(url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  return `c_${(hash >>> 0).toString(36)}`;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

type ParallelResult = {
  url: string;
  title?: string;
  publish_date?: string | null;
  excerpts?: string[];
};

type ParallelOutput = {
  results?: ParallelResult[];
};

export function normalizeCards(output: unknown): SearchResultCard[] {
  const raw = (output as ParallelOutput)?.results;
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(r => r && typeof r.url === 'string')
    .map(r => ({
      id: stableId(r.url),
      title: r.title?.trim() || hostOf(r.url),
      url: r.url,
      source: hostOf(r.url),
      snippet: (r.excerpts ?? []).join(' ').slice(0, 400),
      publishedAt: r.publish_date ?? undefined,
    }));
}
