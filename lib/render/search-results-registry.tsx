'use client';

import { defineRegistry } from '@json-render/react';
import { shadcnComponents } from '@json-render/shadcn';
import { GazeAwareCard } from '@/components/GazeAwareCard';
import { searchResultsCatalog } from './search-results-catalog';

export const { registry: searchResultsRegistry } = defineRegistry(searchResultsCatalog, {
  components: {
    ResultCard: GazeAwareCard,
    Grid: shadcnComponents.Grid,
    Stack: shadcnComponents.Stack,
    Heading: shadcnComponents.Heading,
    Text: shadcnComponents.Text,
  },
});
