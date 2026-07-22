import fs from 'fs';
import path from 'path';
import { VTTChunk } from './types';

interface VTTCue {
  startTime: string;
  endTime: string;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

/**
 * Converts HH:MM:SS.mmm or MM:SS.mmm to seconds
 */
export function timeToSeconds(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  if (parts.length === 3) {
    const hours = parseFloat(parts[0]);
    const minutes = parseFloat(parts[1]);
    const seconds = parseFloat(parts[2]);
    return hours * 3600 + minutes * 60 + seconds;
  } else if (parts.length === 2) {
    const minutes = parseFloat(parts[0]);
    const seconds = parseFloat(parts[1]);
    return minutes * 60 + seconds;
  }
  return 0;
}

/**
 * Formats seconds into HH:MM:SS
 */
export function secondsToTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * Parses raw string content of a VTT file into standard VTTCues
 */
export function parseVTTContent(content: string): VTTCue[] {
  const lines = content.split(/\r?\n/);
  const cues: VTTCue[] = [];
  let currentCue: Partial<VTTCue> | null = null;
  let bufferText: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('WEBVTT') || line.startsWith('NOTE')) {
      continue;
    }

    // Check for timestamp line e.g., 00:00:04.260 --> 00:00:07.740
    const timeMatch = line.match(/^(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3}|\d{2}:\d{2}\.\d{3})/);
    
    if (timeMatch) {
      if (currentCue && bufferText.length > 0) {
        currentCue.text = bufferText.join(' ').replace(/<[^>]*>/g, '').trim();
        if (currentCue.text) {
          cues.push(currentCue as VTTCue);
        }
      }
      
      const startTime = timeMatch[1].split('.')[0];
      const endTime = timeMatch[2].split('.')[0];
      const startSeconds = timeToSeconds(timeMatch[1]);
      const endSeconds = timeToSeconds(timeMatch[2]);

      currentCue = {
        startTime,
        endTime,
        startSeconds,
        endSeconds,
      };
      bufferText = [];
    } else if (currentCue && !/^\d+$/.test(line)) {
      bufferText.push(line);
    }
  }

  if (currentCue && bufferText.length > 0) {
    currentCue.text = bufferText.join(' ').replace(/<[^>]*>/g, '').trim();
    if (currentCue.text) {
      cues.push(currentCue as VTTCue);
    }
  }

  return cues;
}

/**
 * Group VTT cues into sliding window chunks (~4-6 cues per chunk with 1-cue overlap)
 */
export function chunkVTTCues(
  cues: VTTCue[],
  moduleName: string,
  chapterName: string,
  fileName: string,
  chunkSize: number = 5,
  overlap: number = 1
): VTTChunk[] {
  const chunks: VTTChunk[] = [];
  if (cues.length === 0) return chunks;

  let chunkIdx = 1;
  for (let i = 0; i < cues.length; i += (chunkSize - overlap)) {
    const group = cues.slice(i, i + chunkSize);
    if (group.length === 0) break;

    const firstCue = group[0];
    const lastCue = group[group.length - 1];
    const combinedContent = group.map(c => c.text).join(' ');

    const chunkId = `${moduleName}_${chapterName}_chunk_${chunkIdx.toString().padStart(3, '0')}`
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');

    chunks.push({
      id: chunkId,
      module: moduleName,
      chapter: chapterName,
      fileName,
      startTime: firstCue.startTime,
      endTime: lastCue.endTime,
      startSeconds: firstCue.startSeconds,
      endSeconds: lastCue.endSeconds,
      content: combinedContent,
    });

    chunkIdx++;
  }

  return chunks;
}

/**
 * Scans the resources directory and loads all VTT chunks
 */
export function loadAllVTTChunks(resourcesDir: string): VTTChunk[] {
  const allChunks: VTTChunk[] = [];
  if (!fs.existsSync(resourcesDir)) {
    console.warn(`Resources directory not found at ${resourcesDir}`);
    return allChunks;
  }

  const modules = fs.readdirSync(resourcesDir).filter(f => {
    return fs.statSync(path.join(resourcesDir, f)).isDirectory();
  });

  for (const mod of modules) {
    const modPath = path.join(resourcesDir, mod);
    const chapters = fs.readdirSync(modPath).filter(f => {
      return fs.statSync(path.join(modPath, f)).isDirectory();
    });

    for (const chap of chapters) {
      const chapPath = path.join(modPath, chap);
      const files = fs.readdirSync(chapPath).filter(f => f.endsWith('.vtt'));

      for (const file of files) {
        const filePath = path.join(chapPath, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        const cues = parseVTTContent(content);
        const chunks = chunkVTTCues(cues, mod, chap, file);
        allChunks.push(...chunks);
      }
    }
  }

  return allChunks;
}
