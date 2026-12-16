import React from 'react';
import { YearTaxData, FieldExplanation } from '../../types/tax';
import InfoButton from '../InfoButton';
import { Wallet, Euro, FileText } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function IncomeSection({ data, onChange, onShowExplanation }: Props) {
  const inc = data.income;

  const updateField = (field: string, val: number) => {
    onChange({
      ...data,
      income: { ...inc, [field]: val },
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Wallet className="w-3.5 h-3.5" />
          <span>Einnahmen & Bezüge</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Einkommen (Arbeitslohn & Bezüge)</h2>
        <p className="text-xs text-slate-500 mt-1">
          Tragen Sie hier Ihre Einnahmen aus nichtselbstständiger Arbeit gemäß Ihrer Lohnsteuerbescheinigung ein.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="w-5 h-5 text-blue-600" />
          <span>Lohnsteuerbescheinigung (Hauptarbeitgeber)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Bruttoarbeitslohn (€)</span>
              <InfoButton fieldKey="grossSalary" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.grossSalary || ''}
                onChange={(e) => updateField('grossSalary', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Nummer 3 der Lohnsteuerbescheinigung.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Einbehaltene Lohnsteuer (€)</span>
              <InfoButton fieldKey="wageTax" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.wageTax || ''}
                onChange={(e) => updateField('wageTax', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Nummer 4 der Lohnsteuerbescheinigung.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Solidaritätszuschlag (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.solidaritySurcharge || ''}
                onChange={(e) => updateField('solidaritySurcharge', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Nummer 5 der Lohnsteuerbescheinigung.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Kirchensteuer (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.churchTax || ''}
                onChange={(e) => updateField('churchTax', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Nummer 6 der Lohnsteuerbescheinigung.</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Wallet className="w-5 h-5 text-indigo-600" />
          <span>Weitere Einnahmen</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Sonstige Einnahmen / Nebeneinkünfte (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.otherIncome || ''}
                onChange={(e) => updateField('otherIncome', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Kapitalerträge (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={inc.capitalGains || ''}
                onChange={(e) => updateField('capitalGains', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
