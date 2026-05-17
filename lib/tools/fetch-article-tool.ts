import { tool } from 'ai';
import { z } from 'zod';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

const MAX_BODY_CHARS = 8000;

export const fetchArticleTool = tool({
  description:
    'Fetch the full body text of an article by URL. Use only when the user explicitly asks for details a snippet cannot satisfy (exact quotes, specific paragraphs, numbers). Never call more than once per turn.',
  inputSchema: z.object({
    url: z.string().url().describe('Fully-qualified article URL to fetch'),
  }),
  execute: async ({ url }) => {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; assistant-glass/0.1; +https://localhost)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(10_000),
      });

      if (!res.ok) {
        return { url, ok: false as const, error: `HTTP ${res.status}` };
      }

      const html = await res.text();
      const dom = new JSDOM(html, { url });
      const article = new Readability(dom.window.document).parse();

      if (!article?.textContent) {
        return { url, ok: false as const, error: 'No readable content' };
      }

      const body = article.textContent.replace(/\s+/g, ' ').trim().slice(0, MAX_BODY_CHARS);

      return {
        url,
        ok: true as const,
        title: article.title ?? '',
        byline: article.byline ?? undefined,
        body,
      };
    } catch (err) {
      return {
        url,
        ok: false as const,
        error: err instanceof Error ? err.message : 'Fetch failed',
      };
    }
  },
});
