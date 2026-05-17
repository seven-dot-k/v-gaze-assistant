import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { shadcnComponentDefinitions } from '@json-render/shadcn/catalog';
import { z } from 'zod';

export const searchResultsCatalog = defineCatalog(schema, {
  components: {
    ResultCard: {
      props: z.object({
        cardId: z
          .string()
          .describe(
            'Stable id for this card. MUST match the search result id exactly — gaze and click selection rely on it.',
          ),
        title: z.string().describe('Headline of the result. Keep it scannable.'),
        source: z
          .string()
          .describe(
            'Publisher / domain. Shown as the small label above the snippet.',
          ),
        snippet: z
          .string()
          .describe(
            'Short summary, 1–3 sentences. May be a slightly rewritten version of the raw excerpt for clarity.',
          ),
        url: z.string().describe('Absolute URL the "Open" link navigates to.'),
        imageUrl: z
          .string()
          .nullable()
          .describe('Optional preview image URL. Pass null if none.'),
        publishedAt: z
          .string()
          .nullable()
          .describe('ISO date string for the publish date, or null.'),
        tags: z
          .array(z.string())
          .nullable()
          .describe(
            'Optional list of short topic / category labels (max ~3) shown as badges. Pass null or omit if none.',
          ),
      }),
      slots: [],
      description:
        'A search-result card. Renders an image, title, source, snippet, optional tags, and an Open link. This is the primary unit users dwell on with eye-tracking — every result must be exactly one ResultCard.',
      example: {
        cardId: 'card_abc123',
        title: 'Fusion startup hits net-energy gain milestone',
        source: 'reuters.com',
        snippet:
          'A breakthrough in inertial confinement fusion delivered more energy out than in for a sustained run of 20 minutes…',
        url: 'https://example.com/article',
        imageUrl: null,
        publishedAt: '2026-04-22',
        tags: ['fusion', 'energy'],
      },
    },
    Grid: shadcnComponentDefinitions.Grid,
    Stack: shadcnComponentDefinitions.Stack,
    Heading: shadcnComponentDefinitions.Heading,
    Text: shadcnComponentDefinitions.Text,
  },
  actions: {},
});
