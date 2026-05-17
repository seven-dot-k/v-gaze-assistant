import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  type UIMessage,
} from 'ai';
import { pipeJsonRender } from '@json-render/core';
import { glassAgent } from '@/lib/agents/glass-agent';
import type { SearchResultCard } from '@/lib/types/search-result';

export const maxDuration = 60;

type RequestBody = {
  messages: UIMessage[];
  focusedCard?: SearchResultCard | null;
};

export async function POST(req: Request) {
  const { messages, focusedCard }: RequestBody = await req.json();

  const modelMessages = await convertToModelMessages(messages);

  if (focusedCard) {
    modelMessages.push({
      role: 'system',
      content: `[focused-card] ${JSON.stringify(focusedCard)}`,
    });
  }

  const result = await glassAgent.stream({ messages: modelMessages });

  const stream = createUIMessageStream({
    execute: ({ writer }) => {
      writer.merge(pipeJsonRender(result.toUIMessageStream()));
    },
  });

  return createUIMessageStreamResponse({ stream });
}
