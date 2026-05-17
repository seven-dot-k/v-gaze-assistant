import { describe, expect, it } from 'vitest';
import { normalizeCards } from './normalize-cards';

describe('normalizeCards', () => {
  it('returns [] for missing/invalid input', () => {
    expect(normalizeCards(null)).toEqual([]);
    expect(normalizeCards(undefined)).toEqual([]);
    expect(normalizeCards({})).toEqual([]);
    expect(normalizeCards({ results: 'not-an-array' })).toEqual([]);
  });

  it('returns [] for an empty results array', () => {
    expect(normalizeCards({ results: [] })).toEqual([]);
  });

  it('skips entries without a url string', () => {
    const out = normalizeCards({
      results: [
        { url: 'https://a.com/x', title: 'A' },
        { title: 'no url' },
        { url: 42 },
        { url: null },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0].url).toBe('https://a.com/x');
  });

  it('maps parallel.ai shape to SearchResultCard', () => {
    const out = normalizeCards({
      results: [
        {
          url: 'https://www.example.com/article',
          title: '  Example Article  ',
          publish_date: '2026-04-01',
          excerpts: ['First excerpt.', 'Second excerpt.'],
        },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      url: 'https://www.example.com/article',
      title: 'Example Article',
      source: 'example.com',
      snippet: 'First excerpt. Second excerpt.',
      publishedAt: '2026-04-01',
    });
    expect(out[0].id).toMatch(/^c_/);
  });

  it('falls back to hostname when title is missing or blank', () => {
    const out = normalizeCards({
      results: [
        { url: 'https://news.example.com/' },
        { url: 'https://blog.example.com/x', title: '   ' },
      ],
    });
    expect(out[0].title).toBe('news.example.com');
    expect(out[1].title).toBe('blog.example.com');
  });

  it('strips a leading "www." from source', () => {
    const out = normalizeCards({
      results: [{ url: 'https://www.foo.com/p', title: 'F' }],
    });
    expect(out[0].source).toBe('foo.com');
  });

  it('truncates the snippet to 400 chars', () => {
    const long = 'x'.repeat(500);
    const out = normalizeCards({
      results: [{ url: 'https://a.com/p', title: 't', excerpts: [long] }],
    });
    expect(out[0].snippet.length).toBe(400);
  });

  it('produces stable ids per url', () => {
    const a1 = normalizeCards({ results: [{ url: 'https://a.com/x', title: 't' }] })[0];
    const a2 = normalizeCards({ results: [{ url: 'https://a.com/x', title: 't' }] })[0];
    const b = normalizeCards({ results: [{ url: 'https://b.com/x', title: 't' }] })[0];
    expect(a1.id).toBe(a2.id);
    expect(a1.id).not.toBe(b.id);
  });

  it('treats null publish_date as undefined', () => {
    const out = normalizeCards({
      results: [{ url: 'https://a.com/x', title: 't', publish_date: null }],
    });
    expect(out[0].publishedAt).toBeUndefined();
  });

  it('uses the URL as source if it is unparseable', () => {
    const out = normalizeCards({
      results: [{ url: 'not-a-url', title: 't' }],
    });
    expect(out[0].source).toBe('not-a-url');
  });
});
