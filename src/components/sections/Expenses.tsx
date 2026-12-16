import React from 'react';
import { YearTaxData, FieldExplanation } from '../../types/tax';
import InfoButton from '../InfoButton';
import { Briefcase, Euro, Car, Home, Laptop, BookOpen } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function ExpensesSection({ data, onChange, onShowExplanation }: Props) {
  const exp = data.expenses;

  const updateField = (field: string, val: any) => {
    onChange({
      ...data,
      expenses: { ...exp, [field]: val },
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Briefcase className="w-3.5 h-3.5" />
          <span>Berufsbezogene Ausgaben</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Beruf & Werbungskosten</h2>
        <p className="text-xs text-slate-500 mt-1">
          Werbungskosten mindern Ihr zu versteuerndes Einkommen. Der Arbeitnehmer-Pauschbetrag (1.230 €) wird automatisch berücksichtigt.
        </p>
      </div>

      {/* Weg zur Arbeit */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Car className="w-5 h-5 text-blue-600" />
          <span>Entfernungspauschale (Pendlerpauschale)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Entfernung Wohnung – Arbeitsstätte (km)</span>
              <InfoButton fieldKey="commuteKilometers" onShowExplanation={onShowExplanation} />
            </label>
            <input
              type="number"
              value={exp.commuteKilometers || ''}
              onChange={(e) => updateField('commuteKilometers', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Nur die einfache Wegstrecke (Hinweg) angeben.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Arbeitstage im Jahr vor Ort
            </label>
            <input
              type="number"
              value={exp.commuteDays || ''}
              onChange={(e) => updateField('commuteDays', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Regulär ca. 220 bis 230 Tage bei Vollzeit.</span>
          </div>
        </div>
      </div>

      {/* Homeoffice & Arbeitsmittel */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Home className="w-5 h-5 text-indigo-600" />
          <span>Homeoffice & Arbeitsmittel</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Homeoffice-Tage (max. 210 Tage)</span>
              <InfoButton fieldKey="homeOfficeDays" onShowExplanation={onShowExplanation} />
            </label>
            <input
              type="number"
              value={exp.homeOfficeDays || ''}
              onChange={(e) => updateField('homeOfficeDays', parseFloat(e.target.value) || 0)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Pauschale von 6 € pro Tag (max. 1.260 €).</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Arbeitsmittel (PC, Software, Bücher) (€)</span>
              <InfoButton fieldKey="workEquipmentCost" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={exp.workEquipmentCost || ''}
                onChange={(e) => updateField('workEquipmentCost', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Gesamtsumme aller beruflich gekauften Arbeitsmittel.</span>
          </div>
        </div>
      </div>

      {/* Fortbildung & Beiträge */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          <span>Fortbildung & Berufsverbände</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Fortbildungskosten & Seminare (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={exp.trainingCosts || ''}
                onChange={(e) => updateField('trainingCosts', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Gewerkschaft & Berufsverbände (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={exp.professionalAssociationDues || ''}
                onChange={(e) => updateField('professionalAssociationDues', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
