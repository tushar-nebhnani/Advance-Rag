import React from 'react';
import { ScoredChunk } from '@/lib/types';
import { BookOpen, Clock, FileText, Sparkles } from 'lucide-react';

interface CitationBadgeProps {
  chunk: ScoredChunk;
  onSelect?: (chunk: ScoredChunk) => void;
}

export const CitationBadge: React.FC<CitationBadgeProps> = ({ chunk, onSelect }) => {
  return (
    <div 
      onClick={() => onSelect && onSelect(chunk)}
      className="glass-card rounded-xl p-4 border border-sky-500/20 hover:border-sky-400/50 cursor-pointer transition-all duration-200 group relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-sky-500/10 to-transparent rounded-bl-full pointer-events-none" />
      
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
          <BookOpen className="w-3 h-3 text-sky-400" />
          {chunk.module}
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          <Clock className="w-3 h-3 text-emerald-400" />
          {chunk.startTime} - {chunk.endTime}
        </span>
      </div>

      <h4 className="text-sm font-semibold text-slate-200 group-hover:text-sky-300 transition-colors flex items-center gap-1.5 line-clamp-1 mb-1.5">
        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {chunk.chapter.replace(/_/g, ' ')}
      </h4>

      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
        "{chunk.content}"
      </p>

      {chunk.score > 0 && (
        <div className="mt-2 pt-2 border-t border-slate-700/40 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" />
            Relevance Score
          </span>
          <span className="font-mono text-slate-300 font-semibold">
            {(chunk.score * 100).toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  );
};
