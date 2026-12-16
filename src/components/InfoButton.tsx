import React from 'react';
import { HelpCircle } from 'lucide-react';
import { fieldExplanations } from '../data/defaultData';
import { FieldExplanation } from '../types/tax';

interface Props {
  fieldKey: string;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function InfoButton({ fieldKey, onShowExplanation }: Props) {
  const exp = fieldExplanations[fieldKey];
  if (!exp) return null;

  return (
    <button
      type="button"
      onClick={() => onShowExplanation(exp)}
      className="inline-flex items-center text-slate-400 hover:text-blue-600 transition ml-1.5 p-0.5 rounded-full hover:bg-blue-50"
      title="Hilfe & Erklärung anzeigen"
    >
      <HelpCircle className="w-4 h-4" />
    </button>
  );
}
