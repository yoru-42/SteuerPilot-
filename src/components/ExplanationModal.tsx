import React from 'react';
import { X, HelpCircle, FileText, CheckCircle2 } from 'lucide-react';
import { FieldExplanation } from '../types/tax';

interface Props {
  explanation: FieldExplanation | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ExplanationModal({ explanation, isOpen, onClose }: Props) {
  if (!isOpen || !explanation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 transition-all">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-5 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-sm">
              <HelpCircle className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold">Steuer-Hilfe & Erklärung</span>
              <h3 className="text-lg font-bold">{explanation.title}</h3>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-blue-200 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-slate-700 max-h-[75vh] overflow-y-auto">
          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Welche Angabe wird benötigt?
            </h4>
            <p className="text-sm bg-blue-50/60 p-3 rounded-xl border border-blue-100/60 text-slate-800">
              {explanation.needed}
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" /> Wo finde ich diese Information?
            </h4>
            <p className="text-sm bg-indigo-50/60 p-3 rounded-xl border border-indigo-100/60 text-slate-800">
              {explanation.whereToFind}
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Warum wird sie benötigt?
            </h4>
            <p className="text-sm bg-emerald-50/60 p-3 rounded-xl border border-emerald-100/60 text-slate-800">
              {explanation.whyNeeded}
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Steuerspezifische Berücksichtigung
            </h4>
            <p className="text-sm bg-amber-50/60 p-3 rounded-xl border border-amber-100/60 text-slate-800">
              {explanation.taxImpact}
            </p>
          </div>

          <div className="space-y-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-600 flex items-center gap-1.5">
              <FileText className="w-4 h-4" /> Empfohlene Unterlagen zum Upload
            </h4>
            <p className="text-sm bg-purple-50/60 p-3 rounded-xl border border-purple-100/60 font-medium text-slate-800">
              {explanation.docRecommendation}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl shadow-sm transition"
          >
            Verstanden
          </button>
        </div>
      </div>
    </div>
  );
}
