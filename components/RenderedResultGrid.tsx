'use client';

import { ActionProvider, Renderer, StateProvider, VisibilityProvider } from '@json-render/react';
import type { Spec } from '@json-render/core';
import { searchResultsRegistry } from '@/lib/render/search-results-registry';

type Props = {
  spec: Spec | null;
  query: string;
  loading?: boolean;
};

export function RenderedResultGrid({ spec, query, loading }: Props) {
  if (loading && !spec) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse flex-col overflow-hidden rounded-xl bg-muted"
          >
            <div className="flex flex-col gap-2 p-4">
              <div className="h-4 w-3/4 rounded bg-muted-foreground/20" />
              <div className="h-3 w-1/3 rounded bg-muted-foreground/10" />
              <div className="h-3 w-full rounded bg-muted-foreground/10" />
              <div className="h-3 w-5/6 rounded bg-muted-foreground/10" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!spec) return null;

  return (
    <div className="flex flex-col gap-4">
      {query ? (
        <div className="text-sm text-muted-foreground">
          <span>Results for </span>
          <span className="font-medium text-foreground">&ldquo;{query}&rdquo;</span>
        </div>
      ) : null}
      <StateProvider initialState={spec.state ?? {}}>
        <ActionProvider>
          <VisibilityProvider>
            <Renderer spec={spec} registry={searchResultsRegistry} />
          </VisibilityProvider>
        </ActionProvider>
      </StateProvider>
    </div>
  );
}
