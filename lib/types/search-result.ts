export type SearchResultCard = {
  id: string;
  title: string;
  url: string;
  source: string;
  snippet: string;
  imageUrl?: string;
  publishedAt?: string;
  body?: string;
};

export type SearchResultBatch = {
  batchId: string;
  query: string;
  cards: SearchResultCard[];
  createdAt: number;
};
