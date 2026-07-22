import { ScoredChunk } from './types';
import { callGroqLLM } from './groqClient';

/**
 * Re-ranks candidate VTT chunks using LLM scoring to select Top-K chunks
 */
export async function rerankChunks(
  query: string,
  candidates: ScoredChunk[],
  topK: number = 4
): Promise<ScoredChunk[]> {
  if (candidates.length <= topK) {
    return candidates;
  }

  const prompt = `
Query: "${query}"

Here are ${candidates.length} candidate course transcript excerpts:
${candidates.map((c, i) => `[ID ${i+1}] (Module: ${c.module}, Chapter: ${c.chapter}, Time: ${c.startTime}-${c.endTime})
Text: ${c.content}`).join('\n\n')}

Rate each excerpt from 1 to 10 on how relevant and direct it is to answering the query.

Output JSON only:
{
  "ratings": [
    { "id": 1, "score": 9 },
    { "id": 2, "score": 4 },
    ...
  ]
}
`;

  try {
    const responseText = await callGroqLLM(
      prompt,
      'You are a precise Re-ranking evaluator. Output JSON only.',
      'llama-3.1-8b-instant',
      true
    );

    const parsed = JSON.parse(responseText);
    if (Array.isArray(parsed.ratings)) {
      const ratingMap = new Map<number, number>();
      for (const r of parsed.ratings) {
        ratingMap.set(r.id, r.score);
      }

      const reranked = candidates.map((cand, idx) => {
        const llmScore = ratingMap.get(idx + 1) || 5;
        // Combine vector similarity score + LLM rerank score
        const combinedScore = cand.score * 0.4 + (llmScore / 10) * 0.6;
        return {
          ...cand,
          rerankScore: combinedScore,
        };
      });

      reranked.sort((a, b) => (b.rerankScore || 0) - (a.rerankScore || 0));
      return reranked.slice(0, topK);
    }
  } catch (err) {
    console.warn('Re-ranking fallback to vector score sorting:', err);
  }

  return candidates.slice(0, topK);
}
