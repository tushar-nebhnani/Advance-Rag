import { QueryTranslationResult } from './types';
import { callGroqLLM } from './groqClient';

/**
 * Applies Query Translation techniques: Step-back Prompting, Sub-questions, and HyDE
 */
export async function translateQuery(query: string): Promise<QueryTranslationResult> {
  const result: QueryTranslationResult = {
    originalQuery: query,
  };

  try {
    const prompt = `
Given the user query about a video course transcript: "${query}"

Generate 3 translations:
1. "stepBackQuery": A broader, high-level conceptual question related to this topic.
2. "subQuestions": An array of 2 distinct sub-questions that break down the user query.
3. "hydeHypotheticalAnswer": A 2-sentence hypothetical transcript excerpt that would perfectly answer this query.

Output strictly a JSON object:
{
  "stepBackQuery": string,
  "subQuestions": [string, string],
  "hydeHypotheticalAnswer": string
}
`;

    const responseText = await callGroqLLM(
      prompt,
      'You are an expert Query Translation assistant. Output JSON only.',
      'llama-3.3-70b-versatile',
      true
    );

    const parsed = JSON.parse(responseText);
    result.stepBackQuery = parsed.stepBackQuery || `What is the core concept of ${query}?`;
    result.subQuestions = Array.isArray(parsed.subQuestions) ? parsed.subQuestions : [query];
    result.hydeHypotheticalAnswer = parsed.hydeHypotheticalAnswer || query;
  } catch (err) {
    console.warn('Query translation fallback:', err);
    result.stepBackQuery = `What is the fundamental concept behind ${query}?`;
    result.subQuestions = [query];
    result.hydeHypotheticalAnswer = query;
  }

  return result;
}
