'use client';

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import {
  Message,
  MessageContent,
  MessageResponse,
} from '@/components/ai-elements/message';
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from '@/components/ai-elements/tool';
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from '@/components/ai-elements/prompt-input';
import type { ChatStatus } from 'ai';
import type { GlassAgentUIMessage } from '@/lib/agents/glass-agent';

type Props = {
  messages: GlassAgentUIMessage[];
  status: ChatStatus;
  onSubmit: (text: string) => void;
  compact?: boolean;
  placeholder?: string;
};

export function ChatPane({
  messages,
  status,
  onSubmit,
  compact = false,
  placeholder = 'Ask a follow-up…',
}: Props) {
  const handleSubmit = (message: PromptInputMessage) => {
    const text = (message.text ?? '').trim();
    if (!text) return;
    onSubmit(text);
  };

  const visibleMessages = messages.filter((m) =>
    m.parts.some(
      (p) =>
        p.type === 'text' ||
        (p.type === 'tool-fetch_article' && p.state !== 'input-streaming'),
    ),
  );

  const messageList = (
    <Conversation className={compact ? 'flex-1 min-h-0' : 'min-h-0'}>
      <ConversationContent>
        {visibleMessages.map((message) => (
          <Message from={message.role} key={message.id}>
            <MessageContent>
              {message.parts.map((part, i) => {
                if (part.type === 'text') {
                  return (
                    <MessageResponse key={`${message.id}-${i}`}>
                      {part.text}
                    </MessageResponse>
                  );
                }
                if (part.type === 'tool-fetch_article') {
                  const url =
                    typeof part.input === 'object' &&
                    part.input &&
                    'url' in part.input
                      ? String((part.input as { url?: unknown }).url ?? '')
                      : '';
                  return (
                    <Tool key={`${message.id}-${i}`}>
                      <ToolHeader type={`tool-fetch_article`} state={part.state} />
                      <ToolContent>
                        <ToolInput input={{ url }} />
                        {part.state === 'output-available' ? (
                          <ToolOutput
                            output={
                              <pre className="text-xs whitespace-pre-wrap">
                                {JSON.stringify(part.output, null, 2)}
                              </pre>
                            }
                            errorText={undefined}
                          />
                        ) : null}
                      </ToolContent>
                    </Tool>
                  );
                }
                return null;
              })}
            </MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );

  return (
    <div className="flex h-full flex-col">
      {compact ? (
        messageList
      ) : visibleMessages.length > 0 ? (
        messageList
      ) : null}

      <PromptInput onSubmit={handleSubmit} className="mt-2">
        <PromptInputBody>
          <PromptInputTextarea placeholder={placeholder} />
        </PromptInputBody>
        <PromptInputFooter>
          <div />
          <PromptInputSubmit status={status} />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
