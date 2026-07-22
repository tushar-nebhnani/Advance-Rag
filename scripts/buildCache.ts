import fs from 'fs';
import path from 'path';
import { loadAllVTTChunks } from '../src/lib/vttParser';
import { getEmbedding } from '../src/lib/embeddings';

async function buildCache() {
  const resourcesDir = path.join(process.cwd(), 'resources');
  const cacheFile = path.join(process.cwd(), 'vector_cache.json');

  console.log('Scanning VTT resources directory...');
  const chunks = loadAllVTTChunks(resourcesDir);
  console.log(`Found ${chunks.length} VTT chunks.`);

  console.log('Generating fast vector embeddings...');
  const cachedChunks = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const text = `${chunk.module} ${chunk.chapter} ${chunk.content}`;
    const vector = await getEmbedding(text);
    cachedChunks.push({
      ...chunk,
      vector
    });

    if ((i + 1) % 500 === 0 || i === chunks.length - 1) {
      console.log(`Processed ${i + 1}/${chunks.length} chunks...`);
    }
  }

  fs.writeFileSync(cacheFile, JSON.stringify(cachedChunks));
  console.log(`Saved pre-computed vector cache with ${cachedChunks.length} chunks to ${cacheFile}`);
}

buildCache().catch(console.error);
