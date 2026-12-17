import React from 'react';
import { TaxYear, YearTaxData } from '../../types/tax';
import { calculateWerbungskosten } from '../../utils/taxCalculations';
import { Calculator, CheckCircle2, TrendingUp, Shield, Euro, FileText } from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  yearData: YearTaxData;
}

export default function TaxOverviewSection({ selectedYear, yearData }: Props) {
  const inc = yearData.income;
  const exp = yearData.expenses;
  const ins = yearData.insurance;
  const house = yearData.household;

  const grossIncome = inc.grossSalary + inc.otherIncome + inc.capitalGains;

  // Korrekte Werbungskosten-Berechnung (Günstigerprüfung, keine Doppelabzüge, jahrabhängiger Pauschbetrag)
  const wk = calculateWerbungskosten(exp, selectedYear, inc.grossSalary, yearData.entries);

  // Vorsorgeaufwendungen
  const totalVorsorge = ins.healthInsuranceSelf + ins.careInsuranceSelf + ins.pensionInsurance;

  // Handwerker bonus
  const handymanBonus = Math.round(house.handymanCosts * 0.2);
  const householdBonus = Math.round(house.householdServicesCosts * 0.2);
  const totalTaxBonuses = handymanBonus + householdBonus;

  // Zu versteuerndes Einkommen: Einnahmen abzüglich berücksichtigter Werbungskosten und Vorsorge
  const taxableIncome = Math.max(0, grossIncome - wk.effectiveDeduction - totalVorsorge);

  // Progressive Tax Estimation (simplified German income tax formula § 32a EStG)
  const grundfreibetrag = selectedYear === '2024' ? 11604 : 11784;
  let estimatedAnnualTax = 0;

  if (taxableIncome > grundfreibetrag) {
    const y = (taxableIncome - grundfreibetrag) / 10000;
    // Simplified progressive approximation
    estimatedAnnualTax = Math.round((995.21 * y + 1400) * y);
  }

  const finalTaxBurden = Math.max(0, estimatedAnnualTax - totalTaxBonuses);
  const alreadyPaidTax = inc.wageTax;
  const estimatedRefund = Math.max(0, alreadyPaidTax - finalTaxBurden);

  const certCount = (yearData.annualTaxCertificates || []).length;
  const slipCount = (yearData.monthlyPayslips || []).length;

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Calculator className="w-3.5 h-3.5" />
          <span>Steuerberechnung & Zusammenfassung</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Steuerübersicht {selectedYear}</h2>
        <p className="text-xs text-slate-500 mt-1">
          Detaillierte Aufstellung Ihrer Einnahmen, Werbungskosten und der geschätzten Steuererstattung nach deutschem Einkommensteuergesetz (EStG).
        </p>
      </div>

      {/* Main Refund Summary Box */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="space-y-2 text-center md:text-left">
          <span className="text-xs uppercase tracking-wider text-emerald-200 font-semibold block">
            Geschätztes Ergebnis für Steuerjahr {selectedYear}
          </span>
          <h3 className="text-3xl font-black">Voraussichtliche Steuererstattung</h3>
          <p className="text-emerald-100 text-xs max-w-md">
            Basierend auf den von Ihnen gemachten Angaben und den gesetzlichen Pauschalen für das Jahr {selectedYear}.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center min-w-[220px]">
          <span className="text-xs uppercase tracking-wider text-emerald-200 font-semibold block mb-1">
            Erstattungswert
          </span>
          <div className="text-4xl font-black text-white">
            +{estimatedRefund.toLocaleString('de-DE')} €
          </div>
          <span className="text-[11px] text-emerald-100 mt-1 block">
            Bereits gezahlte Lohnsteuer: {alreadyPaidTax.toLocaleString('de-DE')} €
          </span>
        </div>
      </div>

      {/* Detailed Calculation Table */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
        <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          <span>Berechnungsdetails im Detail</span>
        </h3>

        <div className="space-y-4 text-sm text-slate-700">
          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <div>
              <span className="font-medium block">Gesamteinnahmen (Bruttoarbeitslohn + Nebenverdienst)</span>
              {certCount > 0 ? (
                <span className="text-xs text-slate-500">
                  {certCount} Lohnsteuerbescheinigung{certCount > 1 ? 'en' : ''} (maßgebliche Jahreswerte)
                </span>
              ) : slipCount > 0 ? (
                <span className="text-xs text-slate-500">
                  Vorläufige Summe aus {slipCount} Monatsabrechnung{slipCount > 1 ? 'en' : ''}
                </span>
              ) : null}
            </div>
            <span className="font-bold text-slate-900">+{grossIncome.toLocaleString('de-DE')} €</span>
          </div>

          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <div>
              <span className="font-medium block">Werbungskosten (Abgezogen)</span>
              <span className="text-xs text-slate-500">
                {wk.effectiveDeduction === 0 
                  ? 'Keine Werbungskosten wirksam (kein Arbeitslohn)'
                  : wk.usedPauschbetrag 
                  ? `Gesetzlicher Pauschbetrag (${wk.pauschbetrag.toLocaleString('de-DE')} €) – tatsächliche Kosten (${wk.totalActual.toLocaleString('de-DE')} €) liegen darunter`
                  : `Tatsächliche Werbungskosten (${wk.totalActual.toLocaleString('de-DE')} €) – übersteigen den Pauschbetrag (${wk.pauschbetrag.toLocaleString('de-DE')} €)`}
              </span>
            </div>
            <span className="font-bold text-rose-600">
              {wk.effectiveDeduction > 0 ? `-${wk.effectiveDeduction.toLocaleString('de-DE')} €` : '0 €'}
            </span>
          </div>

          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <div>
              <span className="font-medium block">Vorsorgeaufwendungen & Versicherungen</span>
              <span className="text-xs text-slate-400">Kranken-, Pflege- & Rentenversicherung</span>
            </div>
            <span className="font-bold text-rose-600">-{totalVorsorge.toLocaleString('de-DE')} €</span>
          </div>

          <div className="flex justify-between items-center p-3 bg-blue-50/60 rounded-xl border border-blue-100">
            <span className="font-bold text-blue-900">Zu versteuerndes Einkommen (Schätzung)</span>
            <span className="font-black text-blue-900 text-base">{taxableIncome.toLocaleString('de-DE')} €</span>
          </div>

          <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
            <span className="font-medium">Ermittelte Jahreseinkommensteuer</span>
            <span className="font-bold text-slate-900">{estimatedAnnualTax.toLocaleString('de-DE')} €</span>
          </div>

          {totalTaxBonuses > 0 && (
            <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-xl border border-emerald-100">
              <div>
                <span className="font-bold text-emerald-900 block">Direkte Steuerabzüge (§ 35a EStG)</span>
                <span className="text-xs text-emerald-700">Handwerker & haushaltsnahe Dienstleistungen</span>
              </div>
              <span className="font-bold text-emerald-700">-{totalTaxBonuses.toLocaleString('de-DE')} €</span>
            </div>
          )}

          <div className="flex justify-between items-center p-3 bg-slate-100 rounded-xl font-bold">
            <span className="text-slate-800">Einbehaltene Lohnsteuer durch Arbeitgeber</span>
            <span className="text-slate-800">{alreadyPaidTax.toLocaleString('de-DE')} €</span>
          </div>
        </div>
      </div>
    </div>
  );
}
