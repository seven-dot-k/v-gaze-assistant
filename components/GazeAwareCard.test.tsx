import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GazeProvider } from './GazeProvider';
import { GazeAwareCard } from './GazeAwareCard';

type Props = {
  cardId: string;
  title: string;
  source: string;
  snippet: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string | null;
  tags: string[] | null;
};

const PROPS: Props = {
  cardId: 'card-x',
  title: 'Example Title',
  url: 'https://example.com/x',
  source: 'example.com',
  snippet: 'A short snippet for the card.',
  imageUrl: null,
  publishedAt: '2026-04-01',
  tags: null,
};

const renderCard = (overrides: Partial<Props> = {}) =>
  render(
    <GazeProvider>
      <GazeAwareCard props={{ ...PROPS, ...overrides }} />
    </GazeProvider>,
  );

const cardEl = () => screen.getByRole('article');

const isFocused = () => cardEl().className.includes('ring-cyan-400');

describe('GazeAwareCard', () => {
  it('renders title, source, and snippet', () => {
    renderCard();
    expect(screen.getByRole('heading', { name: /example title/i })).toBeInTheDocument();
    expect(screen.getAllByText('example.com').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/short snippet/i)).toBeInTheDocument();
  });

  it('starts unfocused (no cyan ring)', () => {
    renderCard();
    expect(isFocused()).toBe(false);
  });

  it('clicking the card applies the focus ring (click-fallback path)', async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(cardEl());
    expect(isFocused()).toBe(true);
  });

  it('clicking a focused card again unfocuses it (toggle)', async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(cardEl());
    expect(isFocused()).toBe(true);
    await user.click(cardEl());
    expect(isFocused()).toBe(false);
  });

  it('shows the pin glyph when focused via click', async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(cardEl());
    expect(screen.getByText(/Pinned/i)).toBeInTheDocument();
  });

  it('clicking the "Open" link does NOT also focus the card', async () => {
    const user = userEvent.setup();
    renderCard();
    const link = screen.getByRole('link', { name: /open/i });
    await user.click(link);
    expect(isFocused()).toBe(false);
  });

  it('exposes a data-card-id attribute for gaze hit-testing', () => {
    renderCard();
    expect(cardEl().getAttribute('data-card-id')).toBe('card-x');
  });

  it('renders the source as a placeholder when no imageUrl is provided', () => {
    const { container } = renderCard({ imageUrl: null });
    expect(container.querySelector('img')).toBeNull();
  });

  it('renders an <img> when imageUrl is provided', () => {
    const { container } = renderCard({ imageUrl: 'https://example.com/cover.png' });
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute('src', 'https://example.com/cover.png');
  });

  it('renders tag badges when tags are provided', () => {
    renderCard({ tags: ['fusion', 'energy'] });
    expect(screen.getByText('fusion')).toBeInTheDocument();
    expect(screen.getByText('energy')).toBeInTheDocument();
  });

  it('omits the publish date when publishedAt is null', () => {
    renderCard({ publishedAt: null });
    expect(screen.queryByRole('time')).toBeNull();
  });
});
