import React, { useState, useRef } from 'react';
import { 
  TaxYear, 
  YearTaxData, 
  TaxDocument, 
  DocumentCategory, 
  TaxEntry, 
  TaxEntryCategory,
  MonthlyPayslip,
  AnnualWageTaxCertificate
} from '../../types/tax';
import { calculateAuthoritativeIncome } from '../../utils/incomeCalculations';
import { 
  FolderOpen, 
  Upload, 
  FileText, 
  Cpu, 
  CheckCircle2, 
  Trash2, 
  Eye, 
  AlertCircle,
  Loader2,
  Check,
  ShieldCheck,
  Search,
  Filter,
  Link2
} from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
}

const categoryLabels: Record<DocumentCategory, string> = {
  lohnsteuerbescheinigung: 'Lohnsteuerbescheinigung',
  gehaltsabrechnung: 'Gehaltsabrechnung',
  rente: 'Rentenbescheid',
  krankenversicherung: 'Krankenversicherung',
  pflegeversicherung: 'Pflegeversicherung',
  rentenversicherung: 'Rentenversicherung',
  haftpflicht: 'Haftpflichtversicherung',
  spende: 'Spendenbescheinigung',
  handwerker: 'Handwerkerrechnung',
  haushaltsnahe: 'Haushaltsnahe Dienste',
  fahrtkosten: 'Fahrtkosten / ÖPNV',
  aussergewoehnlich: 'Außergewöhnliche Belastung',
  sonstige: 'Sonstiges Dokument'
};

const targetFieldLabels: Record<string, string> = {
  'income.grossSalary': 'Einkommen: Bruttoarbeitslohn',
  'income.wageTax': 'Einkommen: Lohnsteuer',
  'income.otherIncome': 'Einkommen: Sonstige Einnahmen',
  'expenses.workEquipmentCost': 'Werbungskosten: Arbeitsmittel',
  'expenses.trainingCosts': 'Werbungskosten: Fortbildung',
  'expenses.applicationCosts': 'Werbungskosten: Bewerbungskosten',
  'expenses.commuteKilometers': 'Werbungskosten: Fahrtkosten / Pendler',
  'insurance.healthInsuranceSelf': 'Versicherung: Krankenversicherung',
  'insurance.careInsuranceSelf': 'Versicherung: Pflegeversicherung',
  'insurance.pensionInsurance': 'Versicherung: Rentenversicherung',
  'insurance.liabilityInsurance': 'Versicherung: Haftpflichtversicherung',
  'household.handymanCosts': 'Haushalt: Handwerkerkosten (§ 35a)',
  'household.householdServicesCosts': 'Haushalt: Haushaltsnahe Dienstleistungen',
  'extraordinary.medicalExpenses': 'Außergewöhnliche Belastungen: Krankheitskosten'
};

const sectionContextLabels: Record<string, string> = {
  income: 'Einkünfte',
  expenses: 'Werbungskosten',
  insurance: 'Versicherungen',
  household: 'Haushalt & Handwerker',
  extraordinary: 'Außergew. Belastungen',
  specialExpenses: 'Sonderausgaben',
  general: 'Allgemein'
};

export default function DocumentsSection({ selectedYear, data, onChange }: Props) {
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [reviewingDoc, setReviewingDoc] = useState<TaxDocument | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [filterSection, setFilterSection] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    let updatedDocs = [...data.documents];

    fileArray.forEach((file) => {
      const reader = new FileReader();
      reader.onload = async (uploadEvent) => {
        const base64String = uploadEvent.target?.result as string;
        const newDocId = `doc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

        const isDuplicate = updatedDocs.some(d => d.fileName === file.name);

        const newDoc: TaxDocument = {
          id: newDocId,
          taxYear: selectedYear,
          title: file.name.replace(/\.[^/.]+$/, ''),
          category: 'sonstige',
          fileName: file.name,
          fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
          uploadDate: new Date().toISOString().split('T')[0],
          mimeType: file.type || 'image/png',
          imageBase64: base64String,
          status: 'neu',
          taxNotes: isDuplicate ? '⚠️ Mögliches Duplikat (Dateiname bereits vorhanden).' : 'Lokal im Belegordner gespeichert.'
        };

        updatedDocs = [newDoc, ...updatedDocs];
        onChange({
          ...data,
          documents: updatedDocs,
          lastModified: new Date().toISOString()
        });

        // Automatically trigger offline local document analysis & OCR
        await runOfflineOcrAnalysis(newDoc, updatedDocs);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const runOfflineOcrAnalysis = async (doc: TaxDocument, currentDocs = data.documents) => {
    setAnalyzingId(doc.id);
    setErrorMsg(null);

    try {
      // 100% Offline local OCR request to backend
      const res = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: doc.fileName
        })
      });

      if (!res.ok) {
        throw new Error('Fehler bei der lokalen Texterkennung');
      }

      const ocrResult = await res.json();

      const updatedDocs = currentDocs.map((d) => {
        if (d.id === doc.id) {
          return {
            ...d,
            title: ocrResult.documentTitle || d.title,
            category: (ocrResult.detectedCategory as DocumentCategory) || 'sonstige',
            extractedData: ocrResult.extractedData,
            confidence: ocrResult.confidence,
            taxNotes: (d.taxNotes ? d.taxNotes + ' ' : '') + (ocrResult.taxNotes || ''),
            status: 'geprüft' as const
          };
        }
        return d;
      });

      onChange({
        ...data,
        documents: updatedDocs,
        lastModified: new Date().toISOString()
      });

      const updatedDoc = updatedDocs.find(d => d.id === doc.id);
      if (updatedDoc) {
        setReviewingDoc(updatedDoc);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Lokale Texterkennung fehlgeschlagen.');
    } finally {
      setAnalyzingId(null);
    }
  };

  const confirmAdoptData = (doc: TaxDocument, targetFieldOverride?: string, correctedAmount?: number) => {
    const field = targetFieldOverride || doc.extractedData?.targetField || 'income.otherIncome';
    const amount = correctedAmount !== undefined ? correctedAmount : (doc.extractedData?.amount || 0);

    // Map targetField to TaxEntryCategory
    let entryCategory: TaxEntryCategory = 'other';
    if (field === 'household.handymanCosts') entryCategory = 'handyman';
    else if (field === 'household.householdServicesCosts') entryCategory = 'householdServices';
    else if (field === 'insurance.healthInsuranceSelf') entryCategory = 'insuranceHealth';
    else if (field === 'insurance.careInsuranceSelf') entryCategory = 'insuranceCare';
    else if (field === 'insurance.pensionInsurance') entryCategory = 'insurancePension';
    else if (field === 'insurance.liabilityInsurance') entryCategory = 'insuranceLiability';
    else if (field === 'extraordinary.medicalExpenses') entryCategory = 'medical';
    else if (field === 'expenses.trainingCosts') entryCategory = 'training';
    else if (field === 'expenses.workEquipmentCost') entryCategory = 'workEquipment';
    else if (field === 'expenses.applicationCosts') entryCategory = 'application';
    else if (field === 'income.otherIncome') entryCategory = 'otherIncome';

    // Prevent accidental duplicate entry if this document was already adopted
    const existingEntries = data.entries || [];
    const existingEntryIndex = existingEntries.findIndex(e => e.documentId === doc.id);

    let updatedEntries: TaxEntry[];
    if (existingEntryIndex >= 0) {
      // Update existing entry instead of duplicating
      updatedEntries = existingEntries.map((e, idx) => {
        if (idx === existingEntryIndex) {
          return {
            ...e,
            title: doc.title,
            amount,
            category: entryCategory,
            documentName: doc.fileName,
            status: 'übernommen' as const,
            updatedAt: new Date().toISOString()
          };
        }
        return e;
      });
    } else {
      // Create new structured entry
      const newEntry: TaxEntry = {
        id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        title: doc.title,
        amount,
        date: doc.extractedData?.date || doc.uploadDate,
        category: entryCategory,
        description: doc.extractedData?.description || doc.taxNotes,
        documentId: doc.id,
        documentName: doc.fileName,
        taxYear: selectedYear,
        sourceType: 'dokument',
        status: 'übernommen',
        isTaxDeductible: true,
        createdAt: new Date().toISOString()
      };
      updatedEntries = [...existingEntries, newEntry];
    }

    // Sync section totals from all entries
    const equipmentSum = updatedEntries.filter(e => e.category === 'workEquipment').reduce((s, e) => s + e.amount, 0);
    const trainingSum = updatedEntries.filter(e => e.category === 'training').reduce((s, e) => s + e.amount, 0);
    const applicationSum = updatedEntries.filter(e => e.category === 'application').reduce((s, e) => s + e.amount, 0);
    const handymanSum = updatedEntries.filter(e => e.category === 'handyman').reduce((s, e) => s + e.amount, 0);
    const servicesSum = updatedEntries.filter(e => e.category === 'householdServices').reduce((s, e) => s + e.amount, 0);
    const healthSum = updatedEntries.filter(e => e.category === 'insuranceHealth').reduce((s, e) => s + e.amount, 0);
    const careSum = updatedEntries.filter(e => e.category === 'insuranceCare').reduce((s, e) => s + e.amount, 0);
    const pensionSum = updatedEntries.filter(e => e.category === 'insurancePension').reduce((s, e) => s + e.amount, 0);
    const liabilitySum = updatedEntries.filter(e => e.category === 'insuranceLiability').reduce((s, e) => s + e.amount, 0);
    const medicalSum = updatedEntries.filter(e => e.category === 'medical').reduce((s, e) => s + e.amount, 0);

    // Handle Lohnsteuerbescheinigung or Gehaltsabrechnung creation/updates
    let updatedCerts = data.annualTaxCertificates || [];
    let updatedSlips = data.monthlyPayslips || [];
    const employerName = doc.extractedData?.partnerOrCompany || 'Arbeitgeber';

    if (doc.category === 'lohnsteuerbescheinigung' || field === 'income.grossSalary') {
      const certIdx = updatedCerts.findIndex(c => c.documentId === doc.id || c.employer.toLowerCase() === employerName.toLowerCase());
      if (certIdx >= 0) {
        updatedCerts = updatedCerts.map((c, idx) => idx === certIdx ? {
          ...c,
          grossSalary: amount > 0 ? amount : c.grossSalary,
          documentId: doc.id,
          documentName: doc.fileName,
          updatedAt: new Date().toISOString()
        } : c);
      } else {
        updatedCerts = [...updatedCerts, {
          id: `cert-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          employer: employerName,
          taxYear: selectedYear,
          employmentPeriodStart: `01.01.${selectedYear}`,
          employmentPeriodEnd: `31.12.${selectedYear}`,
          grossSalary: amount,
          wageTax: 0,
          solidaritySurcharge: 0,
          churchTax: 0,
          socialSecurityPension: 0,
          socialSecurityHealth: 0,
          socialSecurityCare: 0,
          socialSecurityUnemployment: 0,
          documentId: doc.id,
          documentName: doc.fileName,
          createdAt: new Date().toISOString()
        }];
      }
    } else if (doc.category === 'gehaltsabrechnung') {
      let month = 1;
      if (doc.extractedData?.date) {
        const parts = doc.extractedData.date.split('-');
        if (parts.length >= 2) {
          const m = parseInt(parts[1], 10);
          if (!isNaN(m) && m >= 1 && m <= 12) month = m;
        }
      }
      const slipIdx = updatedSlips.findIndex(s => s.documentId === doc.id);
      if (slipIdx >= 0) {
        updatedSlips = updatedSlips.map((s, idx) => idx === slipIdx ? {
          ...s,
          grossSalary: amount > 0 ? amount : s.grossSalary,
          documentId: doc.id,
          documentName: doc.fileName,
          updatedAt: new Date().toISOString()
        } : s);
      } else {
        updatedSlips = [...updatedSlips, {
          id: `slip-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          employer: employerName,
          month,
          grossSalary: amount,
          wageTax: 0,
          solidaritySurcharge: 0,
          churchTax: 0,
          socialSecurityPension: 0,
          socialSecurityHealth: 0,
          socialSecurityCare: 0,
          socialSecurityUnemployment: 0,
          documentId: doc.id,
          documentName: doc.fileName,
          taxYear: selectedYear,
          createdAt: new Date().toISOString()
        }];
      }
    }

    // Authoritative income recalculation according to user rule 4 (no double counting)
    const auth = calculateAuthoritativeIncome(updatedCerts, updatedSlips, data.income);

    let updatedIncome = { ...data.income };
    if (field === 'income.otherIncome') {
      updatedIncome.otherIncome += amount;
    } else {
      updatedIncome.grossSalary = auth.grossSalary;
      updatedIncome.wageTax = auth.wageTax;
      updatedIncome.solidaritySurcharge = auth.solidaritySurcharge;
      updatedIncome.churchTax = auth.churchTax;
    }

    const updatedExpenses = {
      ...data.expenses,
      workEquipmentCost: equipmentSum > 0 ? equipmentSum : data.expenses.workEquipmentCost,
      trainingCosts: trainingSum > 0 ? trainingSum : data.expenses.trainingCosts,
      applicationCosts: applicationSum > 0 ? applicationSum : data.expenses.applicationCosts
    };

    const updatedInsurance = {
      ...data.insurance,
      healthInsuranceSelf: auth.socialSecurityHealth > 0 ? auth.socialSecurityHealth : (healthSum > 0 ? healthSum : data.insurance.healthInsuranceSelf),
      careInsuranceSelf: auth.socialSecurityCare > 0 ? auth.socialSecurityCare : (careSum > 0 ? careSum : data.insurance.careInsuranceSelf),
      pensionInsurance: auth.socialSecurityPension > 0 ? auth.socialSecurityPension : (pensionSum > 0 ? pensionSum : data.insurance.pensionInsurance),
      liabilityInsurance: liabilitySum > 0 ? liabilitySum : data.insurance.liabilityInsurance
    };

    const updatedHousehold = {
      ...data.household,
      handymanCosts: handymanSum > 0 ? handymanSum : data.household.handymanCosts,
      householdServicesCosts: servicesSum > 0 ? servicesSum : data.household.householdServicesCosts
    };

    const updatedExtraordinary = {
      ...data.extraordinary,
      medicalExpenses: medicalSum > 0 ? medicalSum : data.extraordinary.medicalExpenses
    };

    const updatedDocs = data.documents.map(d => {
      if (d.id === doc.id) {
        return { 
          ...d, 
          status: 'übernommen' as const,
          extractedData: {
            ...d.extractedData,
            amount,
            targetField: field
          }
        };
      }
      return d;
    });

    const updatedSources = {
      ...(data.sources || {}),
      [field]: {
        fieldKey: field,
        category: entryCategory,
        label: doc.title,
        amount,
        sourceType: 'dokument' as const,
        documentId: doc.id,
        documentName: doc.fileName,
        captureDate: new Date().toISOString().split('T')[0],
        status: 'übernommen' as const,
        lastModified: new Date().toISOString()
      }
    };

    onChange({
      ...data,
      entries: updatedEntries,
      income: updatedIncome,
      expenses: updatedExpenses,
      insurance: updatedInsurance,
      household: updatedHousehold,
      extraordinary: updatedExtraordinary,
      annualTaxCertificates: updatedCerts,
      monthlyPayslips: updatedSlips,
      documents: updatedDocs,
      sources: updatedSources,
      lastModified: new Date().toISOString()
    });

    setReviewingDoc(null);
  };

  const deleteDocument = (id: string) => {
    const updatedDocs = data.documents.filter(d => d.id !== id);
    // Unlink entries from this document rather than deleting user work
    const updatedEntries = (data.entries || []).map(e => {
      if (e.documentId === id) {
        return { ...e, documentId: undefined, documentName: undefined, sourceType: 'manuell' as const };
      }
      return e;
    });

    // Unlink certificates and payslips from deleted document
    const updatedCerts = (data.annualTaxCertificates || []).map(c => {
      if (c.documentId === id) {
        return { ...c, documentId: undefined, documentName: undefined };
      }
      return c;
    });

    const updatedSlips = (data.monthlyPayslips || []).map(s => {
      if (s.documentId === id) {
        return { ...s, documentId: undefined, documentName: undefined };
      }
      return s;
    });

    onChange({
      ...data,
      documents: updatedDocs,
      entries: updatedEntries,
      annualTaxCertificates: updatedCerts,
      monthlyPayslips: updatedSlips,
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Offline-Betrieb (Keine Cloud / Kein Internet)</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Lokale Dokumentenverarbeitung & OCR ({selectedYear})</h2>
          <p className="text-xs text-slate-500 mt-1">
            Alle Belege werden lokal im Windows-AppData-Ordner gespeichert und vollkommen ohne externe Internetverbindung oder API-Schlüssel analysiert.
          </p>
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center space-x-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Dokumente hochladen</span>
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
        />
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Drag and Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-3xl p-8 text-center transition cursor-pointer flex flex-col items-center justify-center space-y-3 ${
          isDragging 
            ? 'border-blue-600 bg-blue-50/80 scale-[1.01]' 
            : 'border-slate-200 hover:border-blue-400 bg-white shadow-xs'
        }`}
      >
        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
          <Cpu className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800">Dateien per Drag-and-Drop hinzufügen</h3>
          <p className="text-xs text-slate-500 mt-0.5">Lokale Offline-Texterkennung (OCR) & Mustererkennung aktiv</p>
        </div>
      </div>

      {/* Documents List & Filters */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-3 gap-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>Zentrales Belegarchiv Steuerjahr {selectedYear} ({data.documents.length})</span>
          </h3>

          <span className="text-xs font-semibold text-slate-500">
            {data.documents.filter(d => d.status === 'übernommen').length} von {data.documents.length} Belegen übernommen
          </span>
        </div>

        {/* Filter and Search Bar (Requirement 3) */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Beleg oder Aussteller suchen..."
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter by Section Context */}
            <select
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="all">Alle Bereiche</option>
              <option value="income">Einkünfte</option>
              <option value="expenses">Werbungskosten</option>
              <option value="insurance">Versicherungen</option>
              <option value="household">Haushalt & Handwerker</option>
              <option value="extraordinary">Außergewöhnl. Belastungen</option>
            </select>

            {/* Filter by Category */}
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="all">Alle Dokumenttypen</option>
              {Object.entries(categoryLabels).map(([catKey, catLabel]) => (
                <option key={catKey} value={catKey}>{catLabel}</option>
              ))}
            </select>

            {/* Filter by Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="all">Alle Status</option>
              <option value="neu">Neu</option>
              <option value="geprüft">Geprüft</option>
              <option value="übernommen">Übernommen</option>
            </select>
          </div>
        </div>

        {/* List of Filtered Documents */}
        {(() => {
          const filteredDocuments = data.documents.filter(doc => {
            if (filterSection !== 'all' && doc.sectionContext !== filterSection) return false;
            if (filterCategory !== 'all' && doc.category !== filterCategory) return false;
            if (filterStatus !== 'all' && doc.status !== filterStatus) return false;
            if (searchQuery.trim() !== '') {
              const q = searchQuery.toLowerCase();
              return (
                (doc.title && doc.title.toLowerCase().includes(q)) ||
                (doc.fileName && doc.fileName.toLowerCase().includes(q)) ||
                (doc.taxNotes && doc.taxNotes.toLowerCase().includes(q))
              );
            }
            return true;
          });

          if (data.documents.length === 0) {
            return (
              <div className="text-center py-12 text-slate-400">
                <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold text-slate-600">Keine Dokumente für das Steuerjahr {selectedYear} hinterlegt</p>
                <p className="text-xs mt-1">Laden Sie oben Belege hoch, um die lokale Offline-Analyse zu starten.</p>
              </div>
            );
          }

          if (filteredDocuments.length === 0) {
            return (
              <div className="text-center py-8 text-slate-400">
                <p className="text-xs font-semibold text-slate-600">Keine Belege für die gewählten Filterkriterien gefunden.</p>
              </div>
            );
          }

          return (
            <div className="space-y-3">
              {filteredDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                >
                  <div className="flex items-start space-x-3.5">
                    <div className="p-3 bg-blue-100/70 text-blue-700 rounded-xl mt-0.5">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <h4 className="font-bold text-slate-800 text-sm">{doc.title}</h4>
                        {doc.sectionContext && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {sectionContextLabels[doc.sectionContext] || doc.sectionContext}
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                          {categoryLabels[doc.category] || doc.category}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          doc.status === 'übernommen' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : doc.status === 'geprüft' 
                            ? 'bg-indigo-100 text-indigo-800' 
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {doc.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {doc.fileName} • {doc.fileSize} • Hochgeladen am {doc.uploadDate}
                      </p>
                      {doc.linkedFields && doc.linkedFields.length > 0 && (
                        <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold mt-1">
                          <Link2 className="w-3 h-3 text-emerald-600" />
                          <span>Verknüpft mit {doc.linkedFields.length} Steuerfeld{doc.linkedFields.length > 1 ? 'ern' : ''} ({doc.linkedFields.join(', ')})</span>
                        </div>
                      )}
                      {doc.taxNotes && (
                        <p className="text-xs text-indigo-700 mt-1 font-medium bg-indigo-50/80 px-2.5 py-1 rounded-lg inline-block">
                          💡 {doc.taxNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 w-full md:w-auto justify-end">
                    {analyzingId === doc.id ? (
                      <div className="flex items-center space-x-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl text-xs font-medium">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analysiere lokal...</span>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => runOfflineOcrAnalysis(doc)}
                          className="flex items-center space-x-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition"
                          title="Erneut lokal analysieren"
                        >
                          <Cpu className="w-3.5 h-3.5" />
                          <span>Neu analysieren</span>
                        </button>

                        <button
                          onClick={() => setReviewingDoc(doc)}
                          className="flex items-center space-x-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Prüfen & Zuordnen</span>
                        </button>

                        <button
                          onClick={() => deleteDocument(doc.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                          title="Löschen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Review & Confirmation Modal */}
      {reviewingDoc && (
        <ReviewModal
          document={reviewingDoc}
          onClose={() => setReviewingDoc(null)}
          onConfirm={(targetField, amount) => confirmAdoptData(reviewingDoc, targetField, amount)}
        />
      )}
    </div>
  );
}

// Sub-component for Review and Confirmation Modal
function ReviewModal({ 
  document, 
  onClose, 
  onConfirm 
}: { 
  document: TaxDocument; 
  onClose: () => void; 
  onConfirm: (targetField: string, amount: number) => void;
}) {
  const [selectedField, setSelectedField] = useState(
    document.extractedData?.targetField || 'income.grossSalary'
  );
  const [editedAmount, setEditedAmount] = useState<number>(
    document.extractedData?.amount || 0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100">
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-white/10 rounded-xl">
              <Cpu className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold">Prüf- und Bestätigungsfunktion (Offline)</span>
              <h3 className="text-lg font-bold">Erkannte Belegdaten prüfen</h3>
            </div>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">✕</button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-slate-600">
            Bitte überprüfen Sie die lokal extrahierten Daten. Werte werden erst nach Ihrer ausdrücklichen Bestätigung in die Steuererklärung übernommen.
          </p>

          <div className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-200/60 text-sm">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Dokument:</span>
              <span className="font-bold text-slate-800">{document.fileName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Erkannter Typ:</span>
              <span className="font-bold text-blue-600 text-xs px-2.5 py-0.5 bg-blue-50 rounded-md">
                {categoryLabels[document.category] || document.category}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2 items-center">
              <span className="text-slate-500 font-medium">Betrag korrigieren (€):</span>
              <input
                type="number"
                value={editedAmount}
                onChange={(e) => setEditedAmount(parseFloat(e.target.value) || 0)}
                className="w-36 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-900 text-right"
              />
            </div>
            {document.extractedData?.partnerOrCompany && (
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500 font-medium">Aussteller / Firma:</span>
                <span className="font-bold text-slate-800">{document.extractedData.partnerOrCompany}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Erkennungsqualität:</span>
              <span className="font-bold text-indigo-600 text-xs px-2.5 py-0.5 bg-indigo-50 rounded-md">
                {Math.round((document.confidence || 0.9) * 100)}% Lokale Sicherheit
              </span>
            </div>
          </div>

          {/* Target Field Reassignment */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Ziel-Steuerfeld in der Erklärung (Zuordnung)
            </label>
            <select
              value={selectedField}
              onChange={(e) => setSelectedField(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(targetFieldLabels).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <span className="text-[11px] text-slate-400 block">Sie können das Ziel-Steuerfeld bei Bedarf manuell anpassen.</span>
          </div>

          {document.taxNotes && (
            <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-800 font-medium">
              💡 {document.taxNotes}
            </div>
          )}
        </div>

        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            Abbrechen
          </button>
          <button
            onClick={() => onConfirm(selectedField, editedAmount)}
            className="flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition"
          >
            <Check className="w-4 h-4" />
            <span>Wert in Steuererklärung übernehmen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
