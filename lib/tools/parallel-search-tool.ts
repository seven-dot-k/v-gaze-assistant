import { createSearchTool } from '@parallel-web/ai-sdk-tools';

export const parallelSearchTool = createSearchTool({
  mode: 'agentic',
  max_results: process.env.MAX_PARALLEL_RESULTS
    ? parseInt(process.env.MAX_PARALLEL_RESULTS)
    : 6,
});
