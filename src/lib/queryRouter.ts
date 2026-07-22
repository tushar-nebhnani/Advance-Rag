import { RouterResult } from './types';
import { callGroqLLM } from './groqClient';

/**
 * Routes the query to the appropriate data store: vector-store, auth-db, or s3-documents
 */
export async function routeQuery(query: string): Promise<RouterResult> {
  const prompt = `
I have 3 data sources:
1. auth-db: Stores user profile, account settings, authentication records, and subscription info.
2. vector-store: Stores course transcript vector embeddings, modules, chapters, timestamps, and lecture content.
3. s3-documents: Stores raw course slide PDFs, zip project files, downloadable attachments, and media binaries.

User Query: "${query}"

Which data store is most relevant to answer this query?

Output JSON only:
{
  "selectedStore": "vector-store" | "auth-db" | "s3-documents",
  "rationale": "Brief 1-sentence reason"
}
`;

  try {
    const responseText = await callGroqLLM(
      prompt,
      'You are a Query Routing classifier. Output JSON only.',
      'llama-3.1-8b-instant',
      true
    );
    const parsed = JSON.parse(responseText);
    return {
      selectedStore: parsed.selectedStore || 'vector-store',
      rationale: parsed.rationale || 'Query asks about course content, routed to vector-store.'
    };
  } catch (err) {
    return {
      selectedStore: 'vector-store',
      rationale: 'Defaulting to vector-store for educational course content.'
    };
  }
}
