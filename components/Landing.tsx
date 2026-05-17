'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { buildSpecFromParts } from '@json-render/react';
import type { Spec } from '@json-render/core';
import type { GlassAgentUIMessage } from '@/lib/agents/glass-agent';
import type { SearchResultCard } from '@/lib/types/search-result';
import { DEMO_SPEC } from '@/lib/demo/sample-spec';
import { RenderedResultGrid } from './RenderedResultGrid';
import { ChatPane } from './ChatPane';
import { ActionBar } from './ActionBar';
import { Button } from '@/components/ui/button';
import { useGaze } from './GazeProvider';
import { PromptInputProvider } from '@/components/ai-elements/prompt-input';

const SUGGESTIONS = [
  'Latest news on fusion energy',
  'AI research breakthroughs this week',
  "What's new in space exploration?",
  'Top tech industry headlines today',
];

type ResultCardProps = {
  cardId?: unknown;
  title?: unknown;
  source?: unknown;
  snippet?: unknown;
  url?: unknown;
  imageUrl?: unknown;
  publishedAt?: unknown;
};

function findCardInSpec(spec: Spec | null, cardId: string): SearchResultCard | null {
  if (!spec) return null;
  for (const el of Object.values(spec.elements)) {
    if (el.type !== 'ResultCard') continue;
    const props = el.props as ResultCardProps;
    if (props?.cardId !== cardId) continue;
    return {
      id: cardId,
      title: typeof props.title === 'string' ? props.title : '',
      url: typeof props.url === 'string' ? props.url : '',
      source: typeof props.source === 'string' ? props.source : '',
      snippet: typeof props.snippet === 'string' ? props.snippet : '',
      imageUrl: typeof props.imageUrl === 'string' ? props.imageUrl : undefined,
      publishedAt: typeof props.publishedAt === 'string' ? props.publishedAt : undefined,
    };
  }
  return null;
}

export function Landing() {
  const { resetFocus, focusedCardId } = useGaze();
  const searchParams = useSearchParams();
  const demoMode = searchParams.get('demo') === '1';
  const [demoSpec, setDemoSpec] = useState<Spec | null>(null);
  const [demoQuery, setDemoQuery] = useState<string>('');

  const loadDemo = () => {
    resetFocus();
    setDemoSpec(DEMO_SPEC);
    setDemoQuery('fusion energy breakthrough 2026');
  };

  useEffect(() => {
    if (demoMode && demoSpec === null) {
      loadDemo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode]);

  const { messages, sendMessage, status, setMessages } = useChat<GlassAgentUIMessage>({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  });

  const handleRestart = () => {
    setMessages([]);
    resetFocus();
    setDemoSpec(null);
    setDemoQuery('');
  };

  const liveSpec = useMemo<Spec | null>(() => {
    let spec: Spec | null = null;
    for (const message of messages) {
      const fromParts = buildSpecFromParts(
        message.parts as { type: string; data?: unknown }[],
      );
      if (fromParts) spec = fromParts;
    }
    return spec;
  }, [messages]);

  const liveQuery = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      for (const part of msg.parts) {
        if (
          typeof part.type !== 'string' ||
          !part.type.startsWith('tool-') ||
          !('state' in part) ||
          part.state !== 'output-available' ||
          !('input' in part) ||
          typeof part.input !== 'object' ||
          part.input === null
        ) {
          continue;
        }
        const input = part.input as Record<string, unknown>;
        const q = input.query ?? input.objective;
        if (typeof q === 'string') return q;
      }
    }
    return '';
  }, [messages]);

  const prevSpecKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const key = liveSpec ? Object.keys(liveSpec.elements).sort().join(',') : null;
    if (liveSpec && key !== prevSpecKeyRef.current) {
      resetFocus();
    }
    prevSpecKeyRef.current = key;
  }, [liveSpec, resetFocus]);

  const activeSpec = demoSpec ?? liveSpec;
  const activeQuery = demoSpec ? demoQuery : liveQuery;

  const handleSubmit = (text: string) => {
    if (demoMode || demoSpec) return;
    const focusedCard =
      focusedCardId && liveSpec ? findCardInSpec(liveSpec, focusedCardId) : null;
    sendMessage({ text }, { body: { focusedCard } });
  };

  const isLoading = status === 'submitted' || status === 'streaming';
  const hasGrid = activeSpec !== null || isLoading || messages.length > 0;

  return (
    <PromptInputProvider>
      <main className="flex flex-1 flex-col">
        <ActionBar onRestart={handleRestart} />
        {demoSpec ? (
          <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-full border bg-amber-50 px-3 py-1 text-xs text-amber-900 shadow-sm dark:bg-amber-950 dark:text-amber-100">
            Demo mode — gaze/click works, chat is disabled.
          </div>
        ) : null}
        {hasGrid ? (
          <>
            <aside
              className="fixed top-0 bottom-0 left-0 z-20 flex flex-col border-r bg-background px-4 pt-16 pb-4"
              style={{ width: '30vw' }}
            >
              <ChatPane
                messages={messages}
                status={status}
                onSubmit={handleSubmit}
                compact
              />
            </aside>
            <section
              className="min-h-screen px-6 pt-20 pb-6"
              style={{ marginLeft: '30vw' }}
            >
              <RenderedResultGrid
                spec={activeSpec}
                query={activeQuery}
                loading={isLoading}
              />
            </section>
          </>
        ) : (
          <section className="flex flex-1 flex-col items-center justify-center gap-8 p-6 pt-20">
            <div className="max-w-xl text-center">
              <h1 className="text-3xl font-semibold tracking-tight">Glance</h1>
              <p className="mt-2 text-muted-foreground">
                <span className="text-foreground">First: </span>Enable WebGaze and calibrate in the top action bar (for semi-accurate eye-tracking)  
              </p>
              <p className="mt-2 text-muted-foreground">
                <span className="text-foreground">Then: </span>
                Prompt llm to perform a web search. Look at a result card and follow up with "summarize this" for eye-tracked LLM contextual understanding.
              </p>
            </div>
            <div className="w-full max-w-2xl">
              <ChatPane
                messages={messages}
                status={status}
                onSubmit={handleSubmit}
                placeholder="Ask anything…"
              />
            </div>
            <div className="flex max-w-2xl flex-wrap items-center justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => handleSubmit(s)}
                >
                  {s}
                </Button>
              ))}
            </div>
          </section>
        )}
      </main>
    </PromptInputProvider>
  );
}
