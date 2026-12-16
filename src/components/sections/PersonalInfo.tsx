import React from 'react';
import { YearTaxData, FieldExplanation } from '../../types/tax';
import InfoButton from '../InfoButton';
import { User, MapPin, Landmark, Users } from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
}

export default function PersonalInfoSection({ data, onChange, onShowExplanation }: Props) {
  const p = data.personalInfo;

  const updateField = (field: string, val: any) => {
    onChange({
      ...data,
      personalInfo: { ...p, [field]: val },
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <User className="w-3.5 h-3.5" />
          <span>Stammdaten & Identifikation</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Persönliche Angaben</h2>
        <p className="text-xs text-slate-500 mt-1">
          Diese Angaben werden für die Zuordnung beim Finanzamt und für die Berechnung Ihres Grundfreibetrags benötigt.
        </p>
      </div>

      {/* Section 1: Grunddaten */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <User className="w-5 h-5 text-blue-600" />
          <span>Allgemeine persönliche Daten</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Vorname</span>
              <InfoButton fieldKey="grossSalary" onShowExplanation={onShowExplanation} />
            </label>
            <input
              type="text"
              value={p.firstName}
              onChange={(e) => updateField('firstName', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Nachname
            </label>
            <input
              type="text"
              value={p.lastName}
              onChange={(e) => updateField('lastName', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center">
              <span>Steuer-Identifikationsnummer (Steuer-ID)</span>
            </label>
            <input
              type="text"
              value={p.taxId}
              onChange={(e) => updateField('taxId', e.target.value)}
              placeholder="11 Ziffern (z.B. 11 223 344 556)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-[11px] text-slate-400 mt-1 block">Zu finden auf Ihrem Einkommensteuerbescheid oder Lohnsteuerbescheinigung.</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Geburtsdatum
            </label>
            <input
              type="date"
              value={p.birthDate}
              onChange={(e) => updateField('birthDate', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Familienstand
            </label>
            <select
              value={p.maritalStatus}
              onChange={(e) => updateField('maritalStatus', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="single">Ledig</option>
              <option value="married">Verheiratet (Zusammenveranlagung)</option>
              <option value="divorced">Geschieden</option>
              <option value="widowed">Verwitwet</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Kirchenzugehörigkeit
            </label>
            <select
              value={p.denomination}
              onChange={(e) => updateField('denomination', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ev">Evangelisch (ev)</option>
              <option value="rk">Römisch-Katholisch (rk)</option>
              <option value="none">Keine Religionsgesellschaft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 2: Anschrift */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <MapPin className="w-5 h-5 text-indigo-600" />
          <span>Anschrift (Wohnsitz)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Straße</label>
            <input
              type="text"
              value={p.street}
              onChange={(e) => updateField('street', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Hausnummer</label>
            <input
              type="text"
              value={p.houseNumber}
              onChange={(e) => updateField('houseNumber', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Postleitzahl</label>
            <input
              type="text"
              value={p.postalCode}
              onChange={(e) => updateField('postalCode', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Wohnort / Stadt</label>
            <input
              type="text"
              value={p.city}
              onChange={(e) => updateField('city', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Bankverbindung */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Landmark className="w-5 h-5 text-emerald-600" />
          <span>Bankverbindung (für Steuererstattung)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">IBAN</label>
            <input
              type="text"
              value={p.iban}
              onChange={(e) => updateField('iban', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">BIC</label>
            <input
              type="text"
              value={p.bic}
              onChange={(e) => updateField('bic', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Bankinstitut</label>
            <input
              type="text"
              value={p.bankName}
              onChange={(e) => updateField('bankName', e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
