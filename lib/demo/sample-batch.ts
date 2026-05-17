import type { SearchResultBatch } from '@/lib/types/search-result';

export const DEMO_BATCH: SearchResultBatch = {
  batchId: 'demo_batch',
  query: 'fusion energy breakthrough 2026',
  createdAt: 0,
  cards: [
    {
      id: 'demo_iter',
      title: 'ITER reaches first plasma milestone, ahead of revised schedule',
      url: 'https://example.com/iter-first-plasma',
      source: 'example.com',
      snippet:
        'The ITER tokamak in southern France achieved its first sustained plasma pulse this week, three months ahead of the most recent timeline. Officials emphasized that net energy gain remains years away.',
      publishedAt: '2026-03-12',
    },
    {
      id: 'demo_cfs',
      title: 'Commonwealth Fusion Systems hits 20-tesla magnet record',
      url: 'https://example.com/cfs-magnet',
      source: 'example.com',
      snippet:
        'CFS engineers announced a sustained 20-tesla field from a high-temperature superconductor magnet, a key step toward the company’s SPARC demonstration reactor.',
      publishedAt: '2026-02-28',
    },
    {
      id: 'demo_helion',
      title: 'Helion claims net-positive electricity from sixth-gen prototype',
      url: 'https://example.com/helion-polaris',
      source: 'example.com',
      snippet:
        'Helion’s Polaris machine produced more electricity than was used to drive the plasma, the company says — though peer-reviewed data is not yet available.',
      publishedAt: '2026-04-04',
    },
    {
      id: 'demo_nif',
      title: 'NIF doubles previous fusion ignition yield',
      url: 'https://example.com/nif-yield',
      source: 'example.com',
      snippet:
        'Lawrence Livermore’s National Ignition Facility reported a 7.6 MJ yield on a 2.05 MJ laser drive, more than doubling the December 2022 milestone.',
      publishedAt: '2026-01-19',
    },
    {
      id: 'demo_ts',
      title: 'Tokamak Energy unveils compact spherical tokamak design',
      url: 'https://example.com/tokamak-energy-st',
      source: 'example.com',
      snippet:
        'The UK firm published its ST80-HTS reference design, targeting a 2030 demonstration of long-pulse high-density operation in a spherical configuration.',
      publishedAt: '2026-03-30',
    },
    {
      id: 'demo_policy',
      title: 'US fusion strategy: tax credits expand to private demo plants',
      url: 'https://example.com/fusion-tax-credits',
      source: 'example.com',
      snippet:
        'A bipartisan amendment extends investment tax credits to first-of-a-kind fusion demonstration plants, lowering capital costs for several startups in the pipeline.',
      publishedAt: '2026-04-15',
    },
  ],
};
