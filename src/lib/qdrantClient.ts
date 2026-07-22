import { QdrantClient } from '@qdrant/js-client-rest';
import { VTTChunk, ScoredChunk } from './types';
import { cosineSimilarity } from './embeddings';

const COLLECTION_NAME = 'udemy_vtt_chunks';

let clientInstance: QdrantClient | null = null;
let inMemoryFallbackChunks: VTTChunk[] = [];
let qdrantConnectionTested = false;
let isQdrantConnected = false;

export function getQdrantClient(): QdrantClient {
  if (!clientInstance) {
    let url = process.env.QDRANT_URL || 'http://localhost:6333';
    // Clean URL
    url = url.trim().replace(/\/+$/, '');
    if (url.startsWith('https://') && !url.includes(':6333') && !url.includes(':443')) {
      url = `${url}:6333`;
    }
    const apiKey = process.env.QDRANT_API_KEY;

    clientInstance = new QdrantClient({
      url,
      apiKey: apiKey || undefined,
      checkCompatibility: false,
    });
  }
  return clientInstance;
}

/**
 * Initializes Qdrant collection on Qdrant Cloud or local server
 */
export async function initializeQdrantCollection(): Promise<boolean> {
  if (qdrantConnectionTested) {
    return isQdrantConnected;
  }

  qdrantConnectionTested = true;
  try {
    const client = getQdrantClient();
    const collections = await client.getCollections();
    const exists = collections.collections.some(c => c.name === COLLECTION_NAME);

    if (!exists) {
      await client.createCollection(COLLECTION_NAME, {
        vectors: {
          size: 384,
          distance: 'Cosine',
        },
      });
      console.log(`Created Qdrant Cloud collection: ${COLLECTION_NAME}`);
    }

    isQdrantConnected = true;
    console.log('Successfully connected to Qdrant Cloud Cluster!');
    return true;
  } catch (err) {
    console.warn(`Qdrant Cloud connection attempt error, using fast In-Memory Store fallback:`, err);
    isQdrantConnected = false;
    return false;
  }
}

/**
 * Upserts VTT chunks into Qdrant Cloud (or in-memory store fallback)
 */
export async function upsertChunksToQdrant(chunks: VTTChunk[]): Promise<{ count: number; inQdrant: boolean }> {
  inMemoryFallbackChunks = chunks;

  const connected = await initializeQdrantCollection();
  if (!connected) {
    return { count: chunks.length, inQdrant: false };
  }

  try {
    const client = getQdrantClient();
    const points = chunks.map((chunk, idx) => ({
      id: idx + 1,
      vector: chunk.vector || new Array(384).fill(0),
      payload: {
        chunkId: chunk.id,
        module: chunk.module,
        chapter: chunk.chapter,
        fileName: chunk.fileName,
        startTime: chunk.startTime,
        endTime: chunk.endTime,
        startSeconds: chunk.startSeconds,
        endSeconds: chunk.endSeconds,
        content: chunk.content,
      },
    }));

    const batchSize = 100;
    for (let i = 0; i < points.length; i += batchSize) {
      const batch = points.slice(i, i + batchSize);
      await client.upsert(COLLECTION_NAME, { points: batch });
    }

    console.log(`Successfully upserted ${points.length} chunks to Qdrant Cloud collection: ${COLLECTION_NAME}`);
    return { count: chunks.length, inQdrant: true };
  } catch (err) {
    console.error('Error upserting to Qdrant Cloud:', err);
    return { count: chunks.length, inQdrant: false };
  }
}

/**
 * Searches vector database for top matching chunks
 */
export async function searchQdrant(
  queryVector: number[],
  topK: number = 4
): Promise<ScoredChunk[]> {
  const connected = await initializeQdrantCollection();

  if (connected) {
    try {
      const client = getQdrantClient();
      const results = await client.search(COLLECTION_NAME, {
        vector: queryVector,
        limit: topK,
        with_payload: true,
      });

      if (results && results.length > 0) {
        return results.map(hit => ({
          id: (hit.payload?.chunkId as string) || `chunk_${hit.id}`,
          module: hit.payload?.module as string || 'Module 1',
          chapter: hit.payload?.chapter as string || '',
          fileName: hit.payload?.fileName as string || '',
          startTime: hit.payload?.startTime as string || '00:00:00',
          endTime: hit.payload?.endTime as string || '00:00:00',
          startSeconds: hit.payload?.startSeconds as number || 0,
          endSeconds: hit.payload?.endSeconds as number || 0,
          content: hit.payload?.content as string || '',
          score: hit.score,
        }));
      }
    } catch (err) {
      console.warn('Qdrant Cloud search error, falling back to in-memory cosine search:', err);
    }
  }

  // Fast In-Memory Cosine Search
  const scored = inMemoryFallbackChunks.map(chunk => {
    const score = chunk.vector ? cosineSimilarity(queryVector, chunk.vector) : 0;
    return {
      ...chunk,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export function getLoadedChunksCount(): number {
  return inMemoryFallbackChunks.length;
}

export function getInMemoryChunks(): VTTChunk[] {
  return inMemoryFallbackChunks;
}
