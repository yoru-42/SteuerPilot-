import React, { useState, useId } from 'react';
import { 
  YearTaxData, 
  FieldExplanation, 
  TaxYear, 
  MonthlyPayslip, 
  AnnualWageTaxCertificate, 
  TaxDocument 
} from '../../types/tax';
import InfoButton from '../InfoButton';
import { 
  calculateAuthoritativeIncome, 
  reconcileAllEmployers, 
  MONTH_NAMES_DE, 
  EmployerReconciliation 
} from '../../utils/incomeCalculations';
import ContextualDocumentUpload from '../common/ContextualDocumentUpload';
import { 
  Wallet, 
  Euro, 
  FileText, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Building2, 
  ArrowRight, 
  ShieldCheck, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Paperclip, 
  Sparkles,
  Check,
  X,
  HelpCircle,
  Upload
} from 'lucide-react';

interface Props {
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  onShowExplanation: (exp: FieldExplanation) => void;
  selectedYear: TaxYear;
}

type IncomeSubTab = 'certificates' | 'monthly' | 'reconciliation' | 'other';

export default function IncomeSection({ data, onChange, onShowExplanation, selectedYear }: Props) {
  const [activeSubTab, setActiveSubTab] = useState<IncomeSubTab>('certificates');
  const [selectedEmployerFilter, setSelectedEmployerFilter] = useState<string>('all');

  // Modals state
  const [showCertModal, setShowCertModal] = useState<boolean>(false);
  const [editingCert, setEditingCert] = useState<AnnualWageTaxCertificate | null>(null);

  const [showPayslipModal, setShowPayslipModal] = useState<boolean>(false);
  const [editingPayslip, setEditingPayslip] = useState<MonthlyPayslip | null>(null);

  // Form states for Certificate
  const [certForm, setCertForm] = useState({
    employer: '',
    employmentPeriodStart: '',
    employmentPeriodEnd: '',
    taxClass: '1',
    grossSalary: '',
    wageTax: '',
    solidaritySurcharge: '',
    churchTax: '',
    socialSecurityPension: '',
    socialSecurityHealth: '',
    socialSecurityCare: '',
    socialSecurityUnemployment: '',
    notes: '',
    discrepancyNote: '',
    documentId: '',
    documentName: ''
  });

  // Form states for Monthly Payslip
  const [payslipForm, setPayslipForm] = useState({
    employer: '',
    month: 1,
    grossSalary: '',
    wageTax: '',
    solidaritySurcharge: '',
    churchTax: '',
    socialSecurityPension: '',
    socialSecurityHealth: '',
    socialSecurityCare: '',
    socialSecurityUnemployment: '',
    isCorrection: false,
    correctionType: 'replacement' as 'replacement' | 'addition',
    correctionNote: '',
    notes: '',
    documentId: ''
  });

  const certificates = data.annualTaxCertificates || [];
  const monthlySlips = data.monthlyPayslips || [];
  const inc = data.income;

  // Authoritative calculations and reconciliations
  const authIncome = calculateAuthoritativeIncome(certificates, monthlySlips, inc);
  const reconciliations = reconcileAllEmployers(certificates, monthlySlips);

  // List of unique employers for filters and suggestions
  const allEmployers = Array.from(new Set([
    ...certificates.map(c => c.employer.trim()),
    ...monthlySlips.map(s => s.employer.trim())
  ])).filter(Boolean);

  // Helper to sync changes and recompute authoritative income
  const applyIncomeUpdates = (
    newCerts: AnnualWageTaxCertificate[],
    newSlips: MonthlyPayslip[],
    directIncomeOverrides?: Partial<typeof data.income>
  ) => {
    const updatedAuth = calculateAuthoritativeIncome(newCerts, newSlips, {
      ...inc,
      ...(directIncomeOverrides || {})
    });

    // Update income figures based on authoritative rules (certificate takes precedence)
    const updatedIncome = {
      ...inc,
      ...(directIncomeOverrides || {}),
      grossSalary: updatedAuth.grossSalary,
      wageTax: updatedAuth.wageTax,
      solidaritySurcharge: updatedAuth.solidaritySurcharge,
      churchTax: updatedAuth.churchTax
    };

    // Keep social insurance in sync if provided on certificate/slips
    const updatedInsurance = {
      ...data.insurance,
      pensionInsurance: updatedAuth.socialSecurityPension > 0 ? updatedAuth.socialSecurityPension : data.insurance.pensionInsurance,
      healthInsuranceSelf: updatedAuth.socialSecurityHealth > 0 ? updatedAuth.socialSecurityHealth : data.insurance.healthInsuranceSelf,
      careInsuranceSelf: updatedAuth.socialSecurityCare > 0 ? updatedAuth.socialSecurityCare : data.insurance.careInsuranceSelf,
      unemploymentInsurance: updatedAuth.socialSecurityUnemployment > 0 ? updatedAuth.socialSecurityUnemployment : data.insurance.unemploymentInsurance
    };

    // Update sources map for audit trail
    const updatedSources = { ...(data.sources || {}) };
    if (newCerts.length > 0) {
      updatedSources['income.grossSalary'] = {
        fieldKey: 'income.grossSalary',
        category: 'Einkünfte',
        label: `Bruttoarbeitslohn (${newCerts.length} Lohnsteuerbescheinigung${newCerts.length > 1 ? 'en' : ''})`,
        amount: updatedAuth.grossSalary,
        sourceType: newCerts[0].documentId ? 'dokument' : 'manuell',
        documentId: newCerts[0].documentId,
        documentName: newCerts[0].documentName,
        captureDate: new Date().toISOString().split('T')[0],
        status: 'übernommen',
        lastModified: new Date().toISOString()
      };
      updatedSources['income.wageTax'] = {
        fieldKey: 'income.wageTax',
        category: 'Einbehaltene Steuern',
        label: 'Einbehaltene Lohnsteuer',
        amount: updatedAuth.wageTax,
        sourceType: newCerts[0].documentId ? 'dokument' : 'manuell',
        documentId: newCerts[0].documentId,
        documentName: newCerts[0].documentName,
        captureDate: new Date().toISOString().split('T')[0],
        status: 'übernommen',
        lastModified: new Date().toISOString()
      };
    } else if (newSlips.length > 0) {
      updatedSources['income.grossSalary'] = {
        fieldKey: 'income.grossSalary',
        category: 'Einkünfte',
        label: `Bruttoarbeitslohn (Vorläufig aus ${newSlips.length} Monatsabrechnungen)`,
        amount: updatedAuth.grossSalary,
        sourceType: 'manuell',
        captureDate: new Date().toISOString().split('T')[0],
        status: 'geprüft',
        lastModified: new Date().toISOString()
      };
    }

    onChange({
      ...data,
      income: updatedIncome,
      insurance: updatedInsurance,
      annualTaxCertificates: newCerts,
      monthlyPayslips: newSlips,
      sources: updatedSources,
      lastModified: new Date().toISOString()
    });
  };

  // Certificate Modal Handlers
  const openNewCertModal = (employerPrefill?: string) => {
    setEditingCert(null);
    setCertForm({
      employer: employerPrefill || (allEmployers[0] || ''),
      employmentPeriodStart: `01.01.${selectedYear}`,
      employmentPeriodEnd: `31.12.${selectedYear}`,
      taxClass: '1',
      grossSalary: '',
      wageTax: '',
      solidaritySurcharge: '',
      churchTax: '',
      socialSecurityPension: '',
      socialSecurityHealth: '',
      socialSecurityCare: '',
      socialSecurityUnemployment: '',
      notes: '',
      discrepancyNote: '',
      documentId: '',
      documentName: ''
    });
    setShowCertModal(true);
  };

  const openEditCertModal = (cert: AnnualWageTaxCertificate) => {
    setEditingCert(cert);
    setCertForm({
      employer: cert.employer,
      employmentPeriodStart: cert.employmentPeriodStart || '',
      employmentPeriodEnd: cert.employmentPeriodEnd || '',
      taxClass: cert.taxClass || '1',
      grossSalary: cert.grossSalary ? String(cert.grossSalary) : '',
      wageTax: cert.wageTax ? String(cert.wageTax) : '',
      solidaritySurcharge: cert.solidaritySurcharge ? String(cert.solidaritySurcharge) : '',
      churchTax: cert.churchTax ? String(cert.churchTax) : '',
      socialSecurityPension: cert.socialSecurityPension ? String(cert.socialSecurityPension) : '',
      socialSecurityHealth: cert.socialSecurityHealth ? String(cert.socialSecurityHealth) : '',
      socialSecurityCare: cert.socialSecurityCare ? String(cert.socialSecurityCare) : '',
      socialSecurityUnemployment: cert.socialSecurityUnemployment ? String(cert.socialSecurityUnemployment) : '',
      notes: cert.notes || '',
      discrepancyNote: cert.discrepancyNote || '',
      documentId: cert.documentId || '',
      documentName: cert.documentName || ''
    });
    setShowCertModal(true);
  };

  const saveCertModal = () => {
    if (!certForm.employer.trim()) {
      alert('Bitte geben Sie einen Arbeitgeber ein.');
      return;
    }

    const linkedDoc = data.documents.find(d => d.id === certForm.documentId);

    const certData: AnnualWageTaxCertificate = {
      id: editingCert ? editingCert.id : `cert-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      employer: certForm.employer.trim(),
      taxYear: selectedYear,
      employmentPeriodStart: certForm.employmentPeriodStart || undefined,
      employmentPeriodEnd: certForm.employmentPeriodEnd || undefined,
      taxClass: certForm.taxClass || '1',
      grossSalary: parseFloat(certForm.grossSalary) || 0,
      wageTax: parseFloat(certForm.wageTax) || 0,
      solidaritySurcharge: parseFloat(certForm.solidaritySurcharge) || 0,
      churchTax: parseFloat(certForm.churchTax) || 0,
      socialSecurityPension: parseFloat(certForm.socialSecurityPension) || 0,
      socialSecurityHealth: parseFloat(certForm.socialSecurityHealth) || 0,
      socialSecurityCare: parseFloat(certForm.socialSecurityCare) || 0,
      socialSecurityUnemployment: parseFloat(certForm.socialSecurityUnemployment) || 0,
      notes: certForm.notes.trim() || undefined,
      discrepancyNote: certForm.discrepancyNote.trim() || undefined,
      documentId: certForm.documentId || undefined,
      documentName: linkedDoc?.fileName || certForm.documentName || (editingCert?.documentName),
      createdAt: editingCert ? editingCert.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    let updatedCerts: AnnualWageTaxCertificate[];
    if (editingCert) {
      updatedCerts = certificates.map(c => c.id === editingCert.id ? certData : c);
    } else {
      updatedCerts = [...certificates, certData];
    }

    applyIncomeUpdates(updatedCerts, monthlySlips);
    setShowCertModal(false);
  };

  const deleteCert = (id: string) => {
    if (!confirm('Möchten Sie diese Lohnsteuerbescheinigung wirklich löschen?')) return;
    const updatedCerts = certificates.filter(c => c.id !== id);
    applyIncomeUpdates(updatedCerts, monthlySlips);
  };

  // Payslip Modal Handlers
  const openNewPayslipModal = (monthPrefill?: number, employerPrefill?: string) => {
    setEditingPayslip(null);
    setPayslipForm({
      employer: employerPrefill || (allEmployers[0] || ''),
      month: monthPrefill || 1,
      grossSalary: '',
      wageTax: '',
      solidaritySurcharge: '',
      churchTax: '',
      socialSecurityPension: '',
      socialSecurityHealth: '',
      socialSecurityCare: '',
      socialSecurityUnemployment: '',
      isCorrection: false,
      correctionType: 'replacement',
      correctionNote: '',
      notes: '',
      documentId: ''
    });
    setShowPayslipModal(true);
  };

  const openEditPayslipModal = (slip: MonthlyPayslip) => {
    setEditingPayslip(slip);
    setPayslipForm({
      employer: slip.employer,
      month: slip.month,
      grossSalary: slip.grossSalary ? String(slip.grossSalary) : '',
      wageTax: slip.wageTax ? String(slip.wageTax) : '',
      solidaritySurcharge: slip.solidaritySurcharge ? String(slip.solidaritySurcharge) : '',
      churchTax: slip.churchTax ? String(slip.churchTax) : '',
      socialSecurityPension: slip.socialSecurityPension ? String(slip.socialSecurityPension) : '',
      socialSecurityHealth: slip.socialSecurityHealth ? String(slip.socialSecurityHealth) : '',
      socialSecurityCare: slip.socialSecurityCare ? String(slip.socialSecurityCare) : '',
      socialSecurityUnemployment: slip.socialSecurityUnemployment ? String(slip.socialSecurityUnemployment) : '',
      isCorrection: !!slip.isCorrection,
      correctionType: slip.correctionType || 'replacement',
      correctionNote: slip.correctionNote || '',
      notes: slip.notes || '',
      documentId: slip.documentId || ''
    });
    setShowPayslipModal(true);
  };

  const savePayslipModal = () => {
    if (!payslipForm.employer.trim()) {
      alert('Bitte geben Sie einen Arbeitgeber ein.');
      return;
    }

    const linkedDoc = data.documents.find(d => d.id === payslipForm.documentId);

    const slipData: MonthlyPayslip = {
      id: editingPayslip ? editingPayslip.id : `slip-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      employer: payslipForm.employer.trim(),
      month: payslipForm.month,
      grossSalary: parseFloat(payslipForm.grossSalary) || 0,
      wageTax: parseFloat(payslipForm.wageTax) || 0,
      solidaritySurcharge: parseFloat(payslipForm.solidaritySurcharge) || 0,
      churchTax: parseFloat(payslipForm.churchTax) || 0,
      socialSecurityPension: parseFloat(payslipForm.socialSecurityPension) || 0,
      socialSecurityHealth: parseFloat(payslipForm.socialSecurityHealth) || 0,
      socialSecurityCare: parseFloat(payslipForm.socialSecurityCare) || 0,
      socialSecurityUnemployment: parseFloat(payslipForm.socialSecurityUnemployment) || 0,
      isCorrection: payslipForm.isCorrection,
      correctionType: payslipForm.isCorrection ? payslipForm.correctionType : undefined,
      correctionNote: payslipForm.isCorrection ? payslipForm.correctionNote.trim() : undefined,
      notes: payslipForm.notes.trim() || undefined,
      documentId: payslipForm.documentId || undefined,
      documentName: linkedDoc?.fileName || (editingPayslip?.documentName),
      taxYear: selectedYear,
      createdAt: editingPayslip ? editingPayslip.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    let updatedSlips: MonthlyPayslip[];
    if (editingPayslip) {
      updatedSlips = monthlySlips.map(s => s.id === editingPayslip.id ? slipData : s);
    } else {
      updatedSlips = [...monthlySlips, slipData];
    }

    applyIncomeUpdates(certificates, updatedSlips);
    setShowPayslipModal(false);
  };

  const deletePayslip = (id: string) => {
    if (!confirm('Möchten Sie diese Monatsabrechnung wirklich löschen?')) return;
    const updatedSlips = monthlySlips.filter(s => s.id !== id);
    applyIncomeUpdates(certificates, updatedSlips);
  };

  // Update direct fields for other income
  const updateOtherIncomeField = (field: 'otherIncome' | 'capitalGains', val: number) => {
    applyIncomeUpdates(certificates, monthlySlips, { [field]: val });
  };

  // Save explanation note from reconciliation tab
  const handleSaveDiscrepancyNote = (employer: string, noteText: string) => {
    const updatedCerts = certificates.map(c => {
      if (c.employer.trim().toLowerCase() === employer.trim().toLowerCase()) {
        return { ...c, discrepancyNote: noteText, updatedAt: new Date().toISOString() };
      }
      return c;
    });
    applyIncomeUpdates(updatedCerts, monthlySlips);
  };

  // Filtered monthly slips by selected employer
  const displayedMonthlySlips = selectedEmployerFilter === 'all'
    ? monthlySlips
    : monthlySlips.filter(s => s.employer.trim().toLowerCase() === selectedEmployerFilter.toLowerCase());

  // Count open issues or discrepancies
  const totalDiscrepancies = reconciliations.filter(r => r.hasDiscrepancy).length;
  const totalMissingMonthAlerts = reconciliations.reduce((sum, r) => sum + r.missingMonths.length, 0);

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
          <Wallet className="w-3.5 h-3.5" />
          <span>Einnahmen & Bezüge</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">Einkommen (Arbeitslohn & Bezüge)</h2>
        <p className="text-xs text-slate-500 mt-1">
          Erfassen Sie Ihre jährlichen Lohnsteuerbescheinigungen und verwalten Sie monatliche Gehaltsabrechnungen (Januar bis Dezember) zur lückenlosen Plausibilitätsprüfung.
        </p>
      </div>

      {/* Authoritative Calculation Status Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-3xl p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-blue-200 font-bold block">
              Aktuell steuerlich maßgeblicher Arbeitslohn ({selectedYear})
            </span>
            <div className="text-3xl font-black flex items-center gap-3">
              <span>{authIncome.grossSalary.toLocaleString('de-DE')} €</span>
              <span className={`text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 ${
                authIncome.sourceType === 'certificate' 
                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30'
                  : 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{authIncome.sourceDescription}</span>
              </span>
            </div>
          </div>

          <div className="text-left md:text-right space-y-0.5">
            <span className="text-xs text-blue-200 block">Einbehaltene Lohnsteuer:</span>
            <span className="text-xl font-bold text-white">
              {authIncome.wageTax.toLocaleString('de-DE')} €
            </span>
          </div>
        </div>

        {/* Breakdown bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-sm">
            <span className="text-blue-200 text-[11px] block">Solidaritätszuschlag</span>
            <span className="font-bold text-sm text-white">
              {authIncome.solidaritySurcharge.toLocaleString('de-DE')} €
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-sm">
            <span className="text-blue-200 text-[11px] block">Kirchensteuer</span>
            <span className="font-bold text-sm text-white">
              {authIncome.churchTax.toLocaleString('de-DE')} €
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-sm">
            <span className="text-blue-200 text-[11px] block">Sozialversicherung (AN)</span>
            <span className="font-bold text-sm text-white">
              {authIncome.totalSocialSecurity.toLocaleString('de-DE')} €
            </span>
          </div>
          <div className="bg-white/10 rounded-xl p-2.5 backdrop-blur-sm">
            <span className="text-blue-200 text-[11px] block">Arbeitgeber erfasst</span>
            <span className="font-bold text-sm text-white">
              {allEmployers.length} {allEmployers.length === 1 ? 'Unternehmen' : 'Unternehmen'}
            </span>
          </div>
        </div>

        {/* Notice on Rule 4: No double counting */}
        <div className="flex items-center gap-2 text-[11px] text-blue-100/90 bg-white/5 rounded-xl px-3.5 py-2">
          <Sparkles className="w-3.5 h-3.5 text-blue-300 shrink-0" />
          <span>
            <strong>Gesetzliche Berechnungsregel:</strong> Die Jahresbescheinigung ist die maßgebliche Bemessungsgrundlage. Monatliche Gehaltsabrechnungen dienen der Kontrolle und werden <u>niemals</u> zusätzlich zu den Jahreswerten addiert.
          </span>
        </div>
      </div>

      {/* Direct Contextual Document Upload for Income (Lohnsteuerbescheinigung & Gehaltsabrechnungen) */}
      <ContextualDocumentUpload
        sectionContext="income"
        sectionTitle="Einkünfte & Gehalt"
        selectedYear={selectedYear}
        data={data}
        onChange={onChange}
        allowedFields={[
          { key: 'income.grossSalary', label: 'Bruttoarbeitslohn (Lohnsteuerbescheinigung)', defaultCategory: 'other' },
          { key: 'income.wageTax', label: 'Einbehaltene Lohnsteuer', defaultCategory: 'other' },
          { key: 'income.monthlyPayslips', label: 'Monatliche Gehaltsabrechnung', defaultCategory: 'other' },
          { key: 'income.otherIncome', label: 'Sonstige Einnahmen / Nebeneinkünfte', defaultCategory: 'otherIncome' }
        ]}
      />

      {/* Sub Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('certificates')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeSubTab === 'certificates'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>1. Jahresbescheinigung(en)</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${
            activeSubTab === 'certificates' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {certificates.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('monthly')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeSubTab === 'monthly'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>2. Monatliche Gehaltsabrechnungen</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${
            activeSubTab === 'monthly' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {monthlySlips.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('reconciliation')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition relative ${
            activeSubTab === 'reconciliation'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>3. Abgleich & Differenzprüfung</span>
          {totalDiscrepancies > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
          )}
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${
            totalDiscrepancies > 0 
              ? 'bg-rose-100 text-rose-700 font-black' 
              : activeSubTab === 'reconciliation' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {totalDiscrepancies > 0 ? `${totalDiscrepancies} Abweichung` : 'OK'}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('other')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeSubTab === 'other'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Euro className="w-4 h-4" />
          <span>4. Weitere Einnahmen</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: ANNUAL WAGE TAX CERTIFICATE(S) (Lohnsteuerbescheinigung)          */}
      {/* ========================================================================= */}
      {activeSubTab === 'certificates' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>Elektronische Lohnsteuerbescheinigung(en) für {selectedYear}</span>
              </h3>
              <p className="text-xs text-slate-500">
                Die Jahresbescheinigung Ihres Arbeitgebers enthält die offiziellen Werte für Zeile 3 bis 27.
              </p>
            </div>

            <button
              onClick={() => openNewCertModal()}
              className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition"
            >
              <Plus className="w-4 h-4" />
              <span>Lohnsteuerbescheinigung hinzufügen</span>
            </button>
          </div>

          {certificates.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-sm space-y-4">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl mx-auto flex items-center justify-center">
                <FileText className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h4 className="font-bold text-slate-800 text-base">Noch keine Jahresbescheinigung erfasst</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Legen Sie Ihre Lohnsteuerbescheinigung an oder laden Sie das PDF im Bereich Dokumente hoch. Falls Sie mehrere Arbeitgeber im Steuerjahr hatten, können Sie für jeden eine eigene Bescheinigung hinterlegen.
                </p>
              </div>
              <button
                onClick={() => openNewCertModal()}
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                <Plus className="w-4 h-4" />
                <span>Jetzt Lohnsteuerbescheinigung erfassen</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {certificates.map((cert) => {
                const rec = reconciliations.find(r => r.employer.toLowerCase() === cert.employer.toLowerCase());
                return (
                  <div
                    key={cert.id}
                    className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4 hover:border-blue-200 transition"
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Building2 className="w-4 h-4 text-blue-600" />
                          <h4 className="text-base font-bold text-slate-900">{cert.employer}</h4>
                          <span className="text-[11px] font-semibold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md">
                            Steuerklasse {cert.taxClass || '1'}
                          </span>
                          {cert.documentName && (
                            <span className="text-[11px] font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md flex items-center gap-1">
                              <Paperclip className="w-3 h-3 text-slate-400" />
                              <span>{cert.documentName}</span>
                            </span>
                          )}
                        </div>
                        {(cert.employmentPeriodStart || cert.employmentPeriodEnd) && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            Beschäftigungszeitraum: {cert.employmentPeriodStart || '01.01'} bis {cert.employmentPeriodEnd || '31.12'}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openEditCertModal(cert)}
                          className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Bearbeiten"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCert(cert.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Löschen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Numbers Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-500 block text-[11px]">Nr. 3 Bruttoarbeitslohn</span>
                        <span className="text-base font-black text-slate-900">
                          {cert.grossSalary.toLocaleString('de-DE')} €
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-500 block text-[11px]">Nr. 4 Lohnsteuer</span>
                        <span className="text-base font-bold text-slate-800">
                          {cert.wageTax.toLocaleString('de-DE')} €
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-500 block text-[11px]">Nr. 5 Solidaritätszuschlag</span>
                        <span className="text-base font-bold text-slate-800">
                          {cert.solidaritySurcharge.toLocaleString('de-DE')} €
                        </span>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-500 block text-[11px]">Nr. 6 Kirchensteuer</span>
                        <span className="text-base font-bold text-slate-800">
                          {cert.churchTax.toLocaleString('de-DE')} €
                        </span>
                      </div>
                    </div>

                    {/* Social insurance details */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] pt-1">
                      <div className="p-2.5 bg-slate-50/70 rounded-xl">
                        <span className="text-slate-500 block">Nr. 22a Rentenversicherung:</span>
                        <span className="font-bold text-slate-700">{cert.socialSecurityPension.toLocaleString('de-DE')} €</span>
                      </div>
                      <div className="p-2.5 bg-slate-50/70 rounded-xl">
                        <span className="text-slate-500 block">Nr. 25 Krankenversicherung:</span>
                        <span className="font-bold text-slate-700">{cert.socialSecurityHealth.toLocaleString('de-DE')} €</span>
                      </div>
                      <div className="p-2.5 bg-slate-50/70 rounded-xl">
                        <span className="text-slate-500 block">Nr. 26 Pflegeversicherung:</span>
                        <span className="font-bold text-slate-700">{cert.socialSecurityCare.toLocaleString('de-DE')} €</span>
                      </div>
                      <div className="p-2.5 bg-slate-50/70 rounded-xl">
                        <span className="text-slate-500 block">Nr. 27 Arbeitslosenvers.:</span>
                        <span className="font-bold text-slate-700">{cert.socialSecurityUnemployment.toLocaleString('de-DE')} €</span>
                      </div>
                    </div>

                    {/* Status with monthly slips */}
                    {rec && (
                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2">
                          {rec.hasDiscrepancy ? (
                            <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-lg font-bold flex items-center gap-1.5 text-[11px]">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              <span>Abweichung zu Monatsabrechnungen: {rec.difference.grossSalary > 0 ? '+' : ''}{rec.difference.grossSalary.toLocaleString('de-DE')} € Brutto</span>
                            </span>
                          ) : rec.monthlySlips.length > 0 ? (
                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold flex items-center gap-1.5 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Stimmt mit den {rec.monthlySlips.length} Monatsabrechnungen überein</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">
                              Noch keine Monatsabrechnungen für diesen Arbeitgeber hinterlegt.
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => {
                            setSelectedEmployerFilter(cert.employer);
                            setActiveSubTab('reconciliation');
                          }}
                          className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 self-start sm:self-auto"
                        >
                          <span>Zum Monatsabgleich</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: MONTHLY PAYSLIPS (Gehaltsabrechnungen Januar bis Dezember)         */}
      {/* ========================================================================= */}
      {activeSubTab === 'monthly' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <span>Monatliche Gehaltsabrechnungen ({selectedYear})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Erfassen Sie Ihre Abrechnungen monatsweise (Januar bis Dezember) inklusive Korrektur- und Nachberechnungen.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {allEmployers.length > 1 && (
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
                  <span className="text-xs font-semibold text-slate-500">Arbeitgeber:</span>
                  <select
                    value={selectedEmployerFilter}
                    onChange={(e) => setSelectedEmployerFilter(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
                  >
                    <option value="all">Alle Arbeitgeber</option>
                    {allEmployers.map(emp => (
                      <option key={emp} value={emp}>{emp}</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                onClick={() => openNewPayslipModal()}
                className="flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition"
              >
                <Plus className="w-4 h-4" />
                <span>Monatsabrechnung hinzufügen</span>
              </button>
            </div>
          </div>

          {/* 12 Months Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((monthNum) => {
              const monthName = MONTH_NAMES_DE[monthNum - 1];
              const slipsInMonth = displayedMonthlySlips.filter(s => s.month === monthNum);
              const hasSlips = slipsInMonth.length > 0;
              const hasCorrection = slipsInMonth.some(s => s.isCorrection);

              const monthTotalGross = slipsInMonth.reduce((sum, s) => {
                if (s.isCorrection && s.correctionType === 'replacement') return s.grossSalary;
                return sum + s.grossSalary;
              }, 0);

              const monthTotalTax = slipsInMonth.reduce((sum, s) => {
                if (s.isCorrection && s.correctionType === 'replacement') return s.wageTax;
                return sum + s.wageTax;
              }, 0);

              return (
                <div
                  key={monthNum}
                  className={`rounded-2xl p-4 border transition flex flex-col justify-between min-h-[170px] ${
                    hasSlips
                      ? 'bg-white border-slate-200 shadow-sm hover:border-blue-300'
                      : 'bg-slate-50/60 border-dashed border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-black text-sm text-slate-800">{monthName}</span>
                      {hasSlips ? (
                        <div className="flex items-center gap-1">
                          {hasCorrection && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                              Korrektur
                            </span>
                          )}
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                            {slipsInMonth.length} {slipsInMonth.length === 1 ? 'Abrechnung' : 'Abrechnungen'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400">Offen</span>
                      )}
                    </div>

                    {hasSlips ? (
                      <div className="space-y-1 py-0.5">
                        <div className="text-xs">
                          <span className="text-slate-400 block text-[10px]">Brutto:</span>
                          <span className="font-black text-slate-900 text-sm">
                            {monthTotalGross.toLocaleString('de-DE')} €
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          <span>Lohnsteuer: <strong>{monthTotalTax.toLocaleString('de-DE')} €</strong></span>
                        </div>
                        {slipsInMonth.map(s => (
                          <div key={s.id} className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-100 pt-1 mt-1">
                            <span className="truncate max-w-[110px]" title={s.employer}>{s.employer}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openEditPayslipModal(s)}
                                className="text-slate-400 hover:text-blue-600"
                                title="Bearbeiten"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => deletePayslip(s.id)}
                                className="text-slate-400 hover:text-rose-600"
                                title="Löschen"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-2 text-center">
                        <span className="text-[11px] text-slate-400 block">Noch keine Abrechnung</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 mt-2">
                    <label className="w-full flex items-center justify-center gap-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-bold shadow-xs cursor-pointer transition">
                      <Upload className="w-3 h-3" />
                      <span>{monthName}-Datei hochladen</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        className="hidden"
                        onChange={async (e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            const reader = new FileReader();
                            reader.onload = async (uploadEv) => {
                              const base64 = uploadEv.target?.result as string;
                              
                              // 1. Save document permanently to archive (Requirement 6)
                              const docId = `doc-slip-${selectedYear}-${monthNum}-${Date.now()}`;
                              const newDoc: TaxDocument = {
                                id: docId,
                                taxYear: selectedYear,
                                title: `Gehaltsabrechnung ${monthName} ${selectedYear}`,
                                category: 'gehaltsabrechnung',
                                sectionContext: 'income',
                                fileName: file.name,
                                fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
                                uploadDate: new Date().toISOString().split('T')[0],
                                mimeType: file.type || 'application/pdf',
                                imageBase64: base64,
                                status: 'geprüft',
                                taxNotes: `Hochgeladen für ${monthName} ${selectedYear}.`
                              };

                              const updatedDocs = [newDoc, ...(data.documents || [])];

                              // 2. Perform offline OCR analysis (Requirement 3)
                              try {
                                const res = await fetch('/api/analyze-document', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    fileName: file.name,
                                    fileBase64: base64,
                                    sectionContext: 'income'
                                  })
                                });
                                if (res.ok) {
                                  const ocr = await res.json();
                                  newDoc.extractedData = ocr.extractedData;
                                  newDoc.taxNotes = ocr.taxNotes;
                                }
                              } catch (err) {}

                              // Update parent with new document
                              onChange({
                                ...data,
                                documents: updatedDocs,
                                lastModified: new Date().toISOString()
                              });

                              // 3. Open review & confirmation modal for this month (Requirement 4)
                              // Check if document detected month differs from clicked month (Requirement 2 warning)
                              const detectedM = newDoc.extractedData?.month;
                              if (detectedM && detectedM !== monthNum) {
                                alert(`⚠️ Warnung: Das Dokument enthält nach Texterkennung den Monat ${MONTH_NAMES_DE[detectedM - 1]}, wurde aber in die Karte für ${monthName} hochgeladen. Bitte prüfen Sie die Zuordnung.`);
                              }

                              openNewPayslipModal(monthNum, newDoc.extractedData?.partnerOrCompany || (allEmployers[0] || 'Arbeitgeber'));
                              // Pre-fill amount in payslip form if extracted
                              if (newDoc.extractedData?.amount) {
                                setPayslipForm(prev => ({
                                  ...prev,
                                  month: monthNum,
                                  grossSalary: String(newDoc.extractedData?.amount || ''),
                                  documentId: docId
                                }));
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => openNewPayslipModal(monthNum, selectedEmployerFilter !== 'all' ? selectedEmployerFilter : undefined)}
                      className="text-[10px] font-semibold text-slate-600 hover:text-blue-600 transition block text-center w-full py-0.5"
                    >
                      Manuell erfassen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* List view of all monthly slips */}
          {displayedMonthlySlips.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Alle erfassten Monatsabrechnungen im Detail ({displayedMonthlySlips.length})</span>
              </h4>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="p-3">Monat</th>
                      <th className="p-3">Arbeitgeber</th>
                      <th className="p-3">Typ</th>
                      <th className="p-3">Brutto</th>
                      <th className="p-3">Lohnsteuer</th>
                      <th className="p-3">Soli / Kirche</th>
                      <th className="p-3">Sozialvers.</th>
                      <th className="p-3">Dokument</th>
                      <th className="p-3 text-right">Aktionen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedMonthlySlips
                      .sort((a, b) => a.month - b.month)
                      .map((slip) => (
                        <tr key={slip.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 font-bold text-slate-800">
                            {MONTH_NAMES_DE[slip.month - 1]} ({slip.month < 10 ? `0${slip.month}` : slip.month}/{selectedYear})
                          </td>
                          <td className="p-3 font-medium text-slate-700">{slip.employer}</td>
                          <td className="p-3">
                            {slip.isCorrection ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                                {slip.correctionType === 'replacement' ? 'Ersetzt Vorabrechnung' : 'Nachberechnung'}
                              </span>
                            ) : (
                              <span className="text-slate-400">Regulär</span>
                            )}
                          </td>
                          <td className="p-3 font-black text-slate-900">{slip.grossSalary.toLocaleString('de-DE')} €</td>
                          <td className="p-3 font-semibold text-slate-700">{slip.wageTax.toLocaleString('de-DE')} €</td>
                          <td className="p-3 text-slate-500">{(slip.solidaritySurcharge + slip.churchTax).toLocaleString('de-DE')} €</td>
                          <td className="p-3 text-slate-500">
                            {(slip.socialSecurityPension + slip.socialSecurityHealth + slip.socialSecurityCare + slip.socialSecurityUnemployment).toLocaleString('de-DE')} €
                          </td>
                          <td className="p-3">
                            {slip.documentName ? (
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[11px] font-medium flex items-center gap-1 w-fit">
                                <Paperclip className="w-3 h-3" />
                                <span className="truncate max-w-[120px]">{slip.documentName}</span>
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEditPayslipModal(slip)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition"
                                title="Bearbeiten"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deletePayslip(slip.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition"
                                title="Löschen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: RECONCILIATION & AUDIT (Abgleich & Differenzprüfung)               */}
      {/* ========================================================================= */}
      {activeSubTab === 'reconciliation' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Plausibilitätsabgleich: Monatsabrechnungen vs. Jahresbescheinigung</span>
            </h3>
            <p className="text-xs text-slate-500">
              SteuerPilot vergleicht die summierten 12 Monatsabrechnungen mit den Angaben Ihrer Lohnsteuerbescheinigung und identifiziert eventuelle Differenzen oder fehlende Monate.
            </p>
          </div>

          {reconciliations.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 shadow-sm space-y-3">
              <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-700">Keine Daten zum Abgleich vorhanden</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Erfassen Sie mindestens eine Jahresbescheinigung oder Monatsabrechnungen, um den automatischen Abgleich zu aktivieren.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {reconciliations.map((rec) => {
                return (
                  <div
                    key={rec.employer}
                    className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-6"
                  >
                    {/* Employer header */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Building2 className="w-5 h-5 text-blue-600" />
                          <h4 className="text-lg font-bold text-slate-900">{rec.employer}</h4>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {rec.hasCertificate 
                            ? 'Lohnsteuerbescheinigung vorhanden' 
                            : '⚠️ Noch keine Lohnsteuerbescheinigung hinterlegt (nur Monatsabrechnungen)'}
                        </p>
                      </div>

                      <div>
                        {rec.hasCertificate ? (
                          rec.hasDiscrepancy ? (
                            <span className="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-xl font-bold text-xs flex items-center gap-1.5 border border-amber-200">
                              <AlertTriangle className="w-4 h-4 text-amber-600" />
                              <span>Abweichung erkannt</span>
                            </span>
                          ) : (
                            <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-xl font-bold text-xs flex items-center gap-1.5 border border-emerald-200">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>Vollständig & 100% Abgestimmt</span>
                            </span>
                          )
                        ) : (
                          <button
                            onClick={() => openNewCertModal(rec.employer)}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl font-bold text-xs transition"
                          >
                            + Lohnsteuerbescheinigung erfassen
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Months completeness chips */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-700 block">
                        Vollständigkeit der 12 Abrechnungsmonate:
                      </span>
                      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 text-center text-xs">
                        {rec.monthlySummaries.map((m) => (
                          <div
                            key={m.month}
                            className={`p-2 rounded-xl border text-[11px] font-bold ${
                              m.isMissing
                                ? 'bg-rose-50/70 border-rose-200 text-rose-700'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            }`}
                            title={m.isMissing ? 'Monat fehlt noch' : `${m.grossSalary.toLocaleString('de-DE')} € erfasst`}
                          >
                            <span className="block text-[10px] text-slate-400">{m.monthName.substr(0, 3)}</span>
                            <span className="flex items-center justify-center gap-0.5 mt-0.5">
                              {m.isMissing ? <X className="w-3 h-3 text-rose-500" /> : <Check className="w-3 h-3 text-emerald-600" />}
                            </span>
                          </div>
                        ))}
                      </div>

                      {rec.missingMonths.length > 0 && (
                        <p className="text-xs text-amber-700 font-medium pt-1">
                          ⚠️ {rec.missingMonths.length} Monate noch nicht erfasst:{' '}
                          {rec.missingMonths.map(m => MONTH_NAMES_DE[m - 1]).join(', ')}.
                        </p>
                      )}
                    </div>

                    {/* Detailed Comparison Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                          <tr>
                            <th className="p-3">Steuerfeld</th>
                            <th className="p-3 text-right">Summe 12 Monatsabrechnungen</th>
                            <th className="p-3 text-right">Jahresbescheinigung (Maßgeblich)</th>
                            <th className="p-3 text-right">Differenz (Monate vs. Jahr)</th>
                            <th className="p-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {/* Brutto */}
                          <tr className="hover:bg-slate-50/50">
                            <td className="p-3 font-bold text-slate-800">Bruttoarbeitslohn (Zeile 3)</td>
                            <td className="p-3 text-right font-medium">{rec.monthlyTotal.grossSalary.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold text-slate-900">{rec.certificateTotal.grossSalary.toLocaleString('de-DE')} €</td>
                            <td className={`p-3 text-right font-bold ${
                              Math.abs(rec.difference.grossSalary) > 0.05 ? 'text-amber-700' : 'text-emerald-700'
                            }`}>
                              {rec.difference.grossSalary > 0 ? '+' : ''}{rec.difference.grossSalary.toLocaleString('de-DE')} €
                            </td>
                            <td className="p-3 text-center">
                              {Math.abs(rec.difference.grossSalary) <= 0.05 ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">Identisch</span>
                              ) : (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">Abweichung</span>
                              )}
                            </td>
                          </tr>

                          {/* Lohnsteuer */}
                          <tr className="hover:bg-slate-50/50">
                            <td className="p-3 font-bold text-slate-800">Lohnsteuer (Zeile 4)</td>
                            <td className="p-3 text-right font-medium">{rec.monthlyTotal.wageTax.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold text-slate-900">{rec.certificateTotal.wageTax.toLocaleString('de-DE')} €</td>
                            <td className={`p-3 text-right font-bold ${
                              Math.abs(rec.difference.wageTax) > 0.05 ? 'text-amber-700' : 'text-emerald-700'
                            }`}>
                              {rec.difference.wageTax > 0 ? '+' : ''}{rec.difference.wageTax.toLocaleString('de-DE')} €
                            </td>
                            <td className="p-3 text-center">
                              {Math.abs(rec.difference.wageTax) <= 0.05 ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">Identisch</span>
                              ) : (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">Abweichung</span>
                              )}
                            </td>
                          </tr>

                          {/* Soli */}
                          <tr className="hover:bg-slate-50/50">
                            <td className="p-3 font-medium text-slate-700">Solidaritätszuschlag (Zeile 5)</td>
                            <td className="p-3 text-right">{rec.monthlyTotal.solidaritySurcharge.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold">{rec.certificateTotal.solidaritySurcharge.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right">{rec.difference.solidaritySurcharge.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-center">
                              {Math.abs(rec.difference.solidaritySurcharge) <= 0.05 ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">OK</span>
                              ) : (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">Diff</span>
                              )}
                            </td>
                          </tr>

                          {/* Kirchensteuer */}
                          <tr className="hover:bg-slate-50/50">
                            <td className="p-3 font-medium text-slate-700">Kirchensteuer (Zeile 6)</td>
                            <td className="p-3 text-right">{rec.monthlyTotal.churchTax.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold">{rec.certificateTotal.churchTax.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right">{rec.difference.churchTax.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-center">
                              {Math.abs(rec.difference.churchTax) <= 0.05 ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">OK</span>
                              ) : (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">Diff</span>
                              )}
                            </td>
                          </tr>

                          {/* Sozialversicherung Summe */}
                          <tr className="hover:bg-slate-50/50 bg-slate-50/30">
                            <td className="p-3 font-bold text-slate-800">Gesamte Sozialversicherung (AN)</td>
                            <td className="p-3 text-right font-medium">{rec.monthlyTotal.totalSocialSecurity.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold text-slate-900">{rec.certificateTotal.totalSocialSecurity.toLocaleString('de-DE')} €</td>
                            <td className="p-3 text-right font-bold">
                              {(rec.monthlyTotal.totalSocialSecurity - rec.certificateTotal.totalSocialSecurity).toLocaleString('de-DE')} €
                            </td>
                            <td className="p-3 text-center">
                              {Math.abs(rec.monthlyTotal.totalSocialSecurity - rec.certificateTotal.totalSocialSecurity) <= 0.05 ? (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">Identisch</span>
                              ) : (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-[10px]">Abweichung</span>
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Discrepancy explanation box (Dem Nutzer ermöglichen, Abweichungen zu erklären) */}
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
                      <label className="block text-xs font-bold text-slate-800 flex items-center justify-between">
                        <span>Erklärung zur Abweichung / Notiz für das Finanzamt (optional):</span>
                        <span className="text-[11px] font-normal text-slate-400">z.B. Nachzahlung, Einmalprämie oder geldwerter Vorteil</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          defaultValue={rec.discrepancyNote || ''}
                          placeholder="z.B. Einmalige Bonuszahlung aus November wurde auf Jahresbescheinigung korrigiert..."
                          onBlur={(e) => handleSaveDiscrepancyNote(rec.employer, e.target.value)}
                          className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            const input = (e.currentTarget.previousSibling as HTMLInputElement);
                            handleSaveDiscrepancyNote(rec.employer, input.value);
                            alert('Abweichungserklärung gespeichert.');
                          }}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
                        >
                          Speichern
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: OTHER INCOME (Weitere Einnahmen)                                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'other' && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Euro className="w-5 h-5 text-indigo-600" />
            <span>Weitere steuerpflichtige Einnahmen</span>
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
                  onChange={(e) => updateOtherIncomeField('otherIncome', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Z.B. Einkünfte aus selbstständiger Nebentätigkeit, Vermietung oder Honoraren.
              </span>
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
                  onChange={(e) => updateOtherIncomeField('capitalGains', parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Zinsen, Dividenden und Kursgewinne über dem Sparer-Pauschbetrag (1.000 €).
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ANNUAL WAGE TAX CERTIFICATE                                        */}
      {/* ========================================================================= */}
      {showCertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>{editingCert ? 'Lohnsteuerbescheinigung bearbeiten' : 'Neue Lohnsteuerbescheinigung erfassen'}</span>
              </h3>
              <button
                onClick={() => setShowCertModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Employer & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Arbeitgeber / Firmenname *</label>
                  <input
                    type="text"
                    value={certForm.employer}
                    onChange={(e) => setCertForm({ ...certForm, employer: e.target.value })}
                    placeholder="z.B. Musterbau GmbH"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Steuerklasse</label>
                  <select
                    value={certForm.taxClass}
                    onChange={(e) => setCertForm({ ...certForm, taxClass: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="1">Klasse 1 (Ledig / keine Kinder)</option>
                    <option value="2">Klasse 2 (Alleinerziehend)</option>
                    <option value="3">Klasse 3 (Verheiratet - Hauptverdiener)</option>
                    <option value="4">Klasse 4 (Verheiratet - Standard)</option>
                    <option value="5">Klasse 5 (Verheiratet - Zweitverdiener)</option>
                    <option value="6">Klasse 6 (Zweitjob / Nebenarbeitgeber)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Beschäftigungszeitraum Von</label>
                  <input
                    type="text"
                    value={certForm.employmentPeriodStart}
                    onChange={(e) => setCertForm({ ...certForm, employmentPeriodStart: e.target.value })}
                    placeholder={`01.01.${selectedYear}`}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Beschäftigungszeitraum Bis</label>
                  <input
                    type="text"
                    value={certForm.employmentPeriodEnd}
                    onChange={(e) => setCertForm({ ...certForm, employmentPeriodEnd: e.target.value })}
                    placeholder={`31.12.${selectedYear}`}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Tax values Zeile 3 - 6 */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="font-bold text-slate-800 block text-xs border-b border-slate-200 pb-1">
                  Steuerliche Jahreswerte (Zeile 3 bis 6)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 3: Bruttoarbeitslohn (€) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.grossSalary}
                      onChange={(e) => setCertForm({ ...certForm, grossSalary: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 4: Einbehaltene Lohnsteuer (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.wageTax}
                      onChange={(e) => setCertForm({ ...certForm, wageTax: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 5: Solidaritätszuschlag (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.solidaritySurcharge}
                      onChange={(e) => setCertForm({ ...certForm, solidaritySurcharge: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 6: Kirchensteuer (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.churchTax}
                      onChange={(e) => setCertForm({ ...certForm, churchTax: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Social Security Zeile 22 - 27 */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="font-bold text-slate-800 block text-xs border-b border-slate-200 pb-1">
                  Arbeitnehmeranteile zur Sozialversicherung
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 22a: Rentenversicherung AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.socialSecurityPension}
                      onChange={(e) => setCertForm({ ...certForm, socialSecurityPension: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 25: Krankenversicherung AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.socialSecurityHealth}
                      onChange={(e) => setCertForm({ ...certForm, socialSecurityHealth: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 26: Soziale Pflegeversicherung AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.socialSecurityCare}
                      onChange={(e) => setCertForm({ ...certForm, socialSecurityCare: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Zeile 27: Arbeitslosenversicherung AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={certForm.socialSecurityUnemployment}
                      onChange={(e) => setCertForm({ ...certForm, socialSecurityUnemployment: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Direct File Upload for Lohnsteuerbescheinigung */}
              <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 text-xs flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Lohnsteuerbescheinigung direkt hochladen (PDF, PNG, JPG)</span>
                  </span>
                </div>

                {certForm.documentId ? (
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-blue-200">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-slate-800 text-xs">
                        {certForm.documentName || data.documents.find(d => d.id === certForm.documentId)?.fileName || 'Zugehöriges Dokument'}
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Verknüpft</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCertForm({ ...certForm, documentId: '', documentName: '' })}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold"
                    >
                      Entfernen / Austauschen
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-blue-300 rounded-2xl bg-white/50 hover:bg-white cursor-pointer transition">
                    <Upload className="w-6 h-6 text-blue-500 mb-1" />
                    <span className="font-bold text-slate-700 text-xs">Datei hierher ziehen oder auswählen</span>
                    <span className="text-[10px] text-slate-400">Unterstützt PDF, PNG, JPG</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={async (e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          const reader = new FileReader();
                          reader.onload = async (uploadEv) => {
                            const base64 = uploadEv.target?.result as string;
                            const docId = `doc-cert-${selectedYear}-${Date.now()}`;
                            const newDoc: TaxDocument = {
                              id: docId,
                              taxYear: selectedYear,
                              title: `Lohnsteuerbescheinigung ${certForm.employer || file.name}`,
                              category: 'lohnsteuerbescheinigung',
                              sectionContext: 'income',
                              fileName: file.name,
                              fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
                              uploadDate: new Date().toISOString().split('T')[0],
                              mimeType: file.type || 'application/pdf',
                              imageBase64: base64,
                              status: 'geprüft',
                              taxNotes: `Elektronische Lohnsteuerbescheinigung für ${selectedYear}.`
                            };

                            const updatedDocs = [newDoc, ...(data.documents || [])];

                            try {
                              const res = await fetch('/api/analyze-document', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  fileName: file.name,
                                  fileBase64: base64,
                                  sectionContext: 'income'
                                })
                              });
                              if (res.ok) {
                                const ocr = await res.json();
                                newDoc.extractedData = ocr.extractedData;
                              }
                            } catch (err) {}

                            onChange({
                              ...data,
                              documents: updatedDocs,
                              lastModified: new Date().toISOString()
                            });

                            setCertForm(prev => ({
                              ...prev,
                              documentId: docId,
                              documentName: file.name,
                              grossSalary: newDoc.extractedData?.amount ? String(newDoc.extractedData.amount) : prev.grossSalary,
                              employer: newDoc.extractedData?.partnerOrCompany && newDoc.extractedData.partnerOrCompany !== 'Aussteller lt. Beleg' ? newDoc.extractedData.partnerOrCompany : prev.employer
                            }));
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Discrepancy Note */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Erklärung für Abweichungen zu Monatsabrechnungen (optional)
                </label>
                <input
                  type="text"
                  value={certForm.discrepancyNote}
                  onChange={(e) => setCertForm({ ...certForm, discrepancyNote: e.target.value })}
                  placeholder="z.B. Einmalzahlung Weihnachtsgeld, Sachbezug oder steuerfreie Zuschläge..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={saveCertModal}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Bescheinigung speichern
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: MONTHLY PAYSLIP                                                    */}
      {/* ========================================================================= */}
      {showPayslipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <span>{editingPayslip ? 'Monatsabrechnung bearbeiten' : 'Neue Monatsabrechnung erfassen'}</span>
              </h3>
              <button
                onClick={() => setShowPayslipModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Arbeitgeber *</label>
                  <input
                    type="text"
                    value={payslipForm.employer}
                    onChange={(e) => setPayslipForm({ ...payslipForm, employer: e.target.value })}
                    placeholder="z.B. Firma Muster GmbH"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Abrechnungsmonat *</label>
                  <select
                    value={payslipForm.month}
                    onChange={(e) => setPayslipForm({ ...payslipForm, month: parseInt(e.target.value, 10) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {MONTH_NAMES_DE.map((name, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {idx + 1}. {name} {selectedYear}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Financial amounts */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="font-bold text-slate-800 block text-xs border-b border-slate-200 pb-1">
                  Beträge dieses Monats
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Bruttoarbeitslohn (€) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.grossSalary}
                      onChange={(e) => setPayslipForm({ ...payslipForm, grossSalary: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Einbehaltene Lohnsteuer (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.wageTax}
                      onChange={(e) => setPayslipForm({ ...payslipForm, wageTax: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Solidaritätszuschlag (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.solidaritySurcharge}
                      onChange={(e) => setPayslipForm({ ...payslipForm, solidaritySurcharge: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Kirchensteuer (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.churchTax}
                      onChange={(e) => setPayslipForm({ ...payslipForm, churchTax: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1 text-[11px]">
                      Rentenvers. AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.socialSecurityPension}
                      onChange={(e) => setPayslipForm({ ...payslipForm, socialSecurityPension: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1 text-[11px]">
                      Krankenvers. AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.socialSecurityHealth}
                      onChange={(e) => setPayslipForm({ ...payslipForm, socialSecurityHealth: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1 text-[11px]">
                      Pflegevers. AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.socialSecurityCare}
                      onChange={(e) => setPayslipForm({ ...payslipForm, socialSecurityCare: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1 text-[11px]">
                      Arbeitslosenvers. AN (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={payslipForm.socialSecurityUnemployment}
                      onChange={(e) => setPayslipForm({ ...payslipForm, socialSecurityUnemployment: e.target.value })}
                      placeholder="0.00"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Korrekturabrechnung Option */}
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payslipForm.isCorrection}
                    onChange={(e) => setPayslipForm({ ...payslipForm, isCorrection: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded border-amber-300 focus:ring-amber-500"
                  />
                  <span className="font-bold text-amber-900 text-xs">
                    Dies ist eine Korrekturabrechnung / Nachberechnung
                  </span>
                </label>

                {payslipForm.isCorrection && (
                  <div className="space-y-3 pl-6 pt-1">
                    <div className="space-y-1">
                      <label className="block font-semibold text-amber-900 text-[11px]">
                        Art der Korrektur:
                      </label>
                      <div className="space-y-1 text-slate-700">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="correctionType"
                            value="replacement"
                            checked={payslipForm.correctionType === 'replacement'}
                            onChange={() => setPayslipForm({ ...payslipForm, correctionType: 'replacement' })}
                            className="text-blue-600"
                          />
                          <span>Ersetzt vorherige Abrechnung dieses Monats vollständig (z.B. Tarifkorrektur)</span>
                        </label>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="radio"
                            name="correctionType"
                            value="addition"
                            checked={payslipForm.correctionType === 'addition'}
                            onChange={() => setPayslipForm({ ...payslipForm, correctionType: 'addition' })}
                            className="text-blue-600"
                          />
                          <span>Zusätzliche Nachberechnung / Sonderzahlung (wird hinzugerechnet)</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-amber-900 text-[11px] mb-1">
                        Begründung / Notiz zur Korrektur:
                      </label>
                      <input
                        type="text"
                        value={payslipForm.correctionNote}
                        onChange={(e) => setPayslipForm({ ...payslipForm, correctionNote: e.target.value })}
                        placeholder="z.B. Nachzahlung Tariferhöhung rückwirkend"
                        className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>

            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPayslipModal(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={savePayslipModal}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Abrechnung speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
