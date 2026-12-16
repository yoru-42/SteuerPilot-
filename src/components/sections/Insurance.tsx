import React from 'react';
import { YearTaxData, FieldExplanation } from '../../types/tax';
import InfoButton from '../InfoButton';
import { ShieldCheck, Euro, HeartPulse } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function InsuranceSection({ data, onChange, onShowExplanation }: Props) {
  const ins = data.insurance;

  const updateField = (field: string, val: number) => {
    onChange({
      ...data,
      insurance: { ...ins, [field]: val },
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Vorsorgeaufwendungen</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Versicherungen & Vorsorge</h2>
        <p className="text-xs text-slate-500 mt-1">
          Kranken-, Pflege- und Rentenversicherungen sowie sonstige Vorsorgeaufwendungen wirken steuermindernd.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <HeartPulse className="w-5 h-5 text-blue-600" />
          <span>Kranken- und Pflegeversicherung</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Krankenversicherung (Basisabsicherung) (€)</span>
              <InfoButton fieldKey="healthInsuranceSelf" onShowExplanation={onShowExplanation} />
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={ins.healthInsuranceSelf || ''}
                onChange={(e) => updateField('healthInsuranceSelf', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">Laut Jahresbescheinigung Ihrer Krankenkasse.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Pflegeversicherung (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={ins.careInsuranceSelf || ''}
                onChange={(e) => updateField('careInsuranceSelf', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="w-5 h-5 text-indigo-600" />
          <span>Renten- und Zusatzversicherungen</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Gesetzliche Rentenversicherung / Rürup (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={ins.pensionInsurance || ''}
                onChange={(e) => updateField('pensionInsurance', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Haftpflicht & Berufsunfähigkeit (BU) (€)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400">
                <Euro className="w-4 h-4" />
              </span>
              <input
                type="number"
                value={ins.liabilityInsurance || ''}
                onChange={(e) => updateField('liabilityInsurance', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
