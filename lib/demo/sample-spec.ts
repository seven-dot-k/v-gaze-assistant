import { nestedToFlat } from '@json-render/core';
import type { Spec } from '@json-render/core';
import type { SearchResultBatch } from '@/lib/types/search-result';
import { DEMO_BATCH } from './sample-batch';

export function specFromBatch(batch: SearchResultBatch): Spec {
  return nestedToFlat({
    type: 'Grid',
    props: { columns: 2, gap: 'xl' },
    children: batch.cards.map((card) => ({
      type: 'ResultCard',
      props: {
        cardId: card.id,
        title: card.title,
        source: card.source,
        snippet: card.snippet,
        url: card.url,
        imageUrl: card.imageUrl ?? null,
        publishedAt: card.publishedAt ?? null,
        tags: null,
      },
      children: [],
    })),
  });
}

export const DEMO_SPEC: Spec = specFromBatch(DEMO_BATCH);
