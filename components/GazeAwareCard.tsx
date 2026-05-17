'use client';

import { useEffect, useRef } from 'react';
import { useGaze } from './GazeProvider';

type ResultCardProps = {
  cardId: string;
  title: string;
  source: string;
  snippet: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string | null;
  tags: string[] | null;
};

export function GazeAwareCard({ props }: { props: ResultCardProps }) {
  const { cardId, title, source, snippet, url, imageUrl, publishedAt, tags } = props;
  const ref = useRef<HTMLElement | null>(null);
  const { register, unregister, focusedCardId, selectionSource, selectManually } = useGaze();
  const isFocused = focusedCardId === cardId;

  useEffect(() => {
    if (!cardId) return;
    register(cardId, ref);
    return () => unregister(cardId);
  }, [cardId, register, unregister]);

  const handleClick = () => {
    selectManually(isFocused ? null : cardId);
  };

  const ringClass = isFocused
    ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-background motion-safe:scale-[1.015]'
    : 'ring-1 ring-border';

  return (
    <article
      ref={ref as React.RefObject<HTMLElement>}
      data-card-id={cardId}
      onClick={handleClick}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl bg-card text-card-foreground transition ${ringClass}`}
    >
      {imageUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={imageUrl}
          alt=""
          className="aspect-[3/1] w-full object-cover"
          loading="lazy"
        />
      ) : null}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{title}</h3>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{source}</span>
          {publishedAt ? (
            <>
              <span>·</span>
              <time dateTime={publishedAt}>
                {new Date(publishedAt).toLocaleDateString()}
              </time>
            </>
          ) : null}
        </div>
        {tags && tags.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Topics">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        {snippet ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">{snippet}</p>
        ) : null}

        <div className="mt-auto flex items-center justify-between pt-2 text-xs">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-primary underline-offset-2 hover:underline"
          >
            Open ↗
          </a>
          {isFocused ? (
            <span className="flex items-center gap-1 text-cyan-500" aria-label="focused">
              {selectionSource === 'gaze' ? '👁' : '📌'}
              <span className="sr-only">
                {selectionSource === 'gaze' ? 'Focused via gaze' : 'Pinned'}
              </span>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
