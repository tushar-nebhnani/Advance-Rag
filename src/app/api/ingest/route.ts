import { NextResponse } from 'next/server';
import path from 'path';
import { loadAllVTTChunks } from '@/lib/vttParser';
import { getEmbeddings } from '@/lib/embeddings';
import { upsertChunksToQdrant, getLoadedChunksCount } from '@/lib/qdrantClient';

export async function POST() {
  try {
    const resourcesDir = path.join(process.cwd(), 'resources');
    console.log('Loading VTT files from:', resourcesDir);

    const chunks = loadAllVTTChunks(resourcesDir);
    if (chunks.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'No VTT files found in resources directory.',
        stats: { totalChunks: 0 }
      }, { status: 404 });
    }

    console.log(`Parsed ${chunks.length} chunks from VTT files. Generating embeddings...`);

    // Extract text contents for embedding
    const texts = chunks.map(c => `${c.module} ${c.chapter} ${c.content}`);
    const embeddings = await getEmbeddings(texts);

    // Attach vector embeddings to chunks
    for (let i = 0; i < chunks.length; i++) {
      chunks[i].vector = embeddings[i];
    }

    // Upsert into Qdrant
    const result = await upsertChunksToQdrant(chunks);

    return NextResponse.json({
      success: true,
      message: `Successfully ingested and indexed ${chunks.length} VTT chunks into Qdrant vector store!`,
      stats: {
        totalChunks: chunks.length,
        indexedInQdrant: result.inQdrant,
        modulesCount: new Set(chunks.map(c => c.module)).size,
        chaptersCount: new Set(chunks.map(c => c.chapter)).size,
      }
    });

  } catch (error: any) {
    console.error('Ingestion endpoint error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Ingestion failed'
    }, { status: 500 });
  }
}

export async function GET() {
  const loadedCount = getLoadedChunksCount();
  return NextResponse.json({
    status: 'ready',
    loadedChunksCount: loadedCount
  });
}
