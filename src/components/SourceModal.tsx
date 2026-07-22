import React from 'react';
import { ScoredChunk } from '@/lib/types';
import { X, BookOpen, Clock, FileText, Sparkles } from 'lucide-react';

interface SourceModalProps {
  chunk: ScoredChunk | null;
  onClose: () => void;
}

export const SourceModal: React.FC<SourceModalProps> = ({ chunk, onClose }) => {
  if (!chunk) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-2xl rounded-2xl border border-slate-700 p-6 relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-slate-800/60 rounded-full transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider mb-2">
          <BookOpen className="w-4 h-4" />
          Source Transcript Details
        </div>

        <h3 className="text-lg font-bold text-slate-100 mb-4">
          {chunk.module} &bull; {chunk.chapter.replace(/_/g, ' ')}
        </h3>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 flex items-center gap-3">
            <Clock className="w-5 h-5 text-emerald-400" />
            <div>
              <span className="text-[11px] text-slate-400 block uppercase font-medium">Timestamp Window</span>
              <span className="text-xs font-mono font-semibold text-emerald-300">
                {chunk.startTime} &rarr; {chunk.endTime} ({chunk.startSeconds}s - {chunk.endSeconds}s)
              </span>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <span className="text-[11px] text-slate-400 block uppercase font-medium">Vector Score</span>
              <span className="text-xs font-mono font-semibold text-amber-300">
                {(chunk.score * 100).toFixed(2)}% Match
              </span>
            </div>
          </div>
        </div>

        <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800 text-sm text-slate-300 leading-relaxed font-mono">
          <div className="text-[11px] text-slate-500 mb-2 font-sans font-medium uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            Raw VTT Subtitle Chunk Content:
          </div>
          "{chunk.content}"
        </div>

        <div className="mt-5 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
