export interface VTTChunk {
  id: string;
  module: string;
  chapter: string;
  fileName: string;
  startTime: string;
  endTime: string;
  startSeconds: number;
  endSeconds: number;
  content: string;
  vector?: number[];
}

export interface IngestionStats {
  totalModules: number;
  totalChapters: number;
  totalFiles: number;
  totalChunks: number;
  indexedInQdrant: boolean;
}

export interface GuardrailResult {
  passed: boolean;
  reason?: string;
  maskedQuery?: string;
  flaggedCategory?: 'pii' | 'competitor' | 'malicious' | 'off_topic' | 'none';
}

export interface QueryTranslationResult {
  originalQuery: string;
  stepBackQuery?: string;
  subQuestions?: string[];
  hydeHypotheticalAnswer?: string;
}

export interface RouterResult {
  selectedStore: 'vector-store' | 'auth-db' | 's3-documents';
  rationale: string;
}

export interface ScoredChunk extends VTTChunk {
  score: number;
  rerankScore?: number;
}

export interface CRAGResult {
  relevanceScore: number; // 1 to 10
  isSufficient: boolean;
  extractedKeywords?: string[];
  retryCount: number;
  rewrittenQuery?: string;
}

export interface ExecutionTraceStep {
  step: 'input_guardrails' | 'query_translation' | 'query_routing' | 'retrieval' | 'reranking' | 'crag_evaluation' | 'output_guardrails';
  name: string;
  status: 'passed' | 'failed' | 'retried' | 'completed';
  details: any;
  timestamp: number;
}

export interface RAGResponse {
  answer: string;
  sources: ScoredChunk[];
  trace: ExecutionTraceStep[];
  guardrails: {
    inputPassed: boolean;
    outputPassed: boolean;
    inputFlag?: string;
  };
  crag: CRAGResult;
}
