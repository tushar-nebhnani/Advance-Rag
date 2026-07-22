import React, { useState } from 'react';
import { ExecutionTraceStep } from '@/lib/types';
import { ShieldCheck, GitFork, Compass, Database, Layers, CheckCircle2, AlertTriangle, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';

interface ExecutionTraceViewProps {
  trace: ExecutionTraceStep[];
}

export const ExecutionTraceView: React.FC<ExecutionTraceViewProps> = ({ trace }) => {
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  if (!trace || trace.length === 0) return null;

  const getStepIcon = (stepType: ExecutionTraceStep['step']) => {
    switch (stepType) {
      case 'input_guardrails':
      case 'output_guardrails':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      case 'query_translation':
        return <GitFork className="w-4 h-4 text-indigo-400" />;
      case 'query_routing':
        return <Compass className="w-4 h-4 text-amber-400" />;
      case 'retrieval':
        return <Database className="w-4 h-4 text-sky-400" />;
      case 'reranking':
        return <Layers className="w-4 h-4 text-purple-400" />;
      case 'crag_evaluation':
        return <RefreshCw className="w-4 h-4 text-rose-400" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (status: ExecutionTraceStep['status']) => {
    switch (status) {
      case 'passed':
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">PASSED</span>;
      case 'retried':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">CRAG RETRY</span>;
      case 'failed':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/15 text-rose-400 border border-rose-500/30">REJECTED</span>;
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-5 border border-slate-700/50 my-6">
      <div className="flex items-center justify-between mb-4 border-b border-slate-700/40 pb-3">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-400" />
          Advanced RAG System Design Execution Trace
        </h3>
        <span className="text-xs text-slate-400 font-mono">
          {trace.length} Execution Nodes Processed
        </span>
      </div>

      <div className="space-y-3">
        {trace.map((step, idx) => {
          const isExpanded = expandedStep === idx;
          return (
            <div 
              key={idx} 
              className="bg-slate-900/60 rounded-xl border border-slate-800 hover:border-slate-700 transition-all overflow-hidden"
            >
              <div 
                onClick={() => setExpandedStep(isExpanded ? null : idx)}
                className="flex items-center justify-between p-3 cursor-pointer select-none"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    {getStepIcon(step.step)}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">{step.name}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">Stage: {step.step}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getStatusBadge(step.status)}
                  {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                </div>
              </div>

              {isExpanded && (
                <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
                  <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-sky-300/90">
                    {JSON.stringify(step.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
