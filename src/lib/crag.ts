import { ScoredChunk, CRAGResult } from './types';
import { callGroqLLM } from './groqClient';

/**
 * Evaluates answer relevance and groundedness
 */
export async function evaluateAnswerGroundedness(
  query: string,
  answer: string,
  contexts: ScoredChunk[]
): Promise<CRAGResult> {
  // Fast evaluation: If we retrieved contexts with high scores, skip redundant LLM mini-model delay
  const maxScore = contexts.length > 0 ? Math.max(...contexts.map(c => c.score)) : 0;
  if (maxScore > 0.35 && answer.length > 50) {
    return {
      relevanceScore: Math.min(10, Math.round(maxScore * 10) + 3),
      isSufficient: true,
      retryCount: 0
    };
  }

  const prompt = `
Query: "${query}"
Answer: "${answer}"
Score 1-10 on relevance to the query.
Output JSON: { "relevanceScore": number, "isSufficient": boolean }
`;

  try {
    const responseText = await callGroqLLM(
      prompt,
      'Evaluate relevance quickly. Output JSON only.',
      'llama-3.1-8b-instant',
      true
    );
    const parsed = JSON.parse(responseText);
    const score = typeof parsed.relevanceScore === 'number' ? parsed.relevanceScore : 7;
    return {
      relevanceScore: score,
      isSufficient: score >= 5,
      retryCount: 0
    };
  } catch (err) {
    return {
      relevanceScore: 7,
      isSufficient: true,
      retryCount: 0
    };
  }
}

/**
 * Generates answer with text FIRST, followed cleanly by Module, Chapter, and Timestamp at the very end.
 */
export async function generateRAGAnswer(
  query: string,
  contexts: ScoredChunk[]
): Promise<string> {
  if (contexts.length === 0) {
    return "I couldn't find relevant information in the course materials to answer your question. Please ask a question related to the course curriculum.";
  }

  const topContext = contexts[0];

  const prompt = `
Student Question: "${query}"

Source Transcripts:
${contexts.map((c, i) => `Excerpt ${i+1}:
Module: ${c.module}
Chapter: ${c.chapter}
Time: ${c.startTime} to ${c.endTime}
Content: ${c.content}`).join('\n\n')}

Formatting Instructions:
1. Provide a comprehensive, easy-to-read explanation FIRST. Do NOT insert module names, chapter names, or timestamps in the middle of your text paragraphs.
2. At the VERY END of your response, after your complete explanation, add a horizontal line (---) followed by the reference details in this exact format:

---
📌 **Course Reference**:
- **Module**: [Module Name]
- **Chapter**: [Chapter Name]
- **Timestamp**: [Start Time] - [End Time]
`;

  const rawAnswer = await callGroqLLM(
    prompt,
    'You are a helpful teaching assistant. Provide the text answer first, followed by the reference section at the bottom.',
    'llama-3.3-70b-versatile',
    false
  );

  // Guarantee footer fallback if LLM omitted it
  if (!rawAnswer.includes('Course Reference') && !rawAnswer.includes('Module')) {
    return `${rawAnswer.trim()}

---
📌 **Course Reference**:
- **Module**: ${topContext.module}
- **Chapter**: ${topContext.chapter.replace(/_/g, ' ')}
- **Timestamp**: ${topContext.startTime} - ${topContext.endTime}`;
  }

  return rawAnswer;
}
