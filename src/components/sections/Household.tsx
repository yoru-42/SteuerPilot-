import React from 'react';
import { YearTaxData, FieldExplanation } from '../../types/tax';
import InfoButton from '../InfoButton';
import { Home, Euro, Sparkles } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function HouseholdSection({ data, onChange, onShowExplanation }: Props) {
  const h = data.household;

  const updateField = (field: string, val: number) => {
    onChange({
      ...data,
      household: { ...h, [field]: val },
      lastModified: new Date().toISOString()
    });
  };

  const handymanTaxBonus = Math.round(h.handymanCosts * 0.2);
  const servicesTaxBonus = Math.round(h.householdServicesCosts * 0.2);

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Home className="w-3.5 h-3.5" />
          <span>Handwerker & haushaltsnahe Dienste</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Haushalt und Dienstleistungen (§ 35a EStG)</h2>
        <p className="text-xs text-slate-500 mt-1">
          Ausgaben für Handwerker im eigenen Haushalt werden direkt von Ihrer Steuerschuld abgezogen (20% der Lohnkosten).
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Home className="w-5 h-5 text-blue-600" />
          <span>Handwerkerleistungen (§ 35a Abs. 3 EStG)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Handwerkerkosten (nur Lohnkosten) (€)</span>
              <InfoButton fieldKey="handymanCosts" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={h.handymanCosts || ''}
                onChange={(e) => updateField('handymanCosts', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Ohne Materialkosten (Material ist nicht absetzbar).</span>
          </div>

          <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-100 flex flex-col justify-center">
            <span className="text-xs uppercase tracking-wider text-emerald-800 font-semibold flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-emerald-600" /> Direkter Steuerbonus (20%)
            </span>
            <div className="text-2xl font-black text-emerald-700 mt-1">
              +{handymanTaxBonus} €
            </div>
            <span className="text-[11px] text-emerald-600 mt-0.5">Wird direkt von Ihrer Steuerschuld abgezogen.</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          <span>Haushaltsnahe Dienstleistungen (§ 35a Abs. 2 EStG)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Haushaltsnahe Dienstleistungen (z.B. Putzfee) (€)</span>
              <InfoButton fieldKey="householdServicesCosts" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={h.householdServicesCosts || ''}
                onChange={(e) => updateField('householdServicesCosts', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="bg-indigo-50 rounded-2xl p-5 border border-indigo-100 flex flex-col justify-center">
            <span className="text-xs uppercase tracking-wider text-indigo-800 font-semibold flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Direkter Steuerbonus (20%)
            </span>
            <div className="text-2xl font-black text-indigo-700 mt-1">
              +{servicesTaxBonus} €
            </div>
            <span className="text-[11px] text-indigo-600 mt-0.5">Maximaler Abzug 4.000 € pro Jahr.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
