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
import { calculateAuthoritativeIncome, MONTH_NAMES_DE } from '../../utils/incomeCalculations';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Eye, 
  Trash2, 
  Plus, 
  Paperclip, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  X, 
  Link2,
  FolderOpen,
  Calendar,
  Building2,
  Euro
} from 'lucide-react';

export interface FieldOption {
  key: string;
  label: string;
  defaultCategory: TaxEntryCategory | string;
}

interface Props {
  sectionContext: 'income' | 'expenses' | 'insurance' | 'household' | 'extraordinary' | 'specialExpenses';
  sectionTitle: string;
  selectedYear: TaxYear;
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
  allowedFields: FieldOption[];
}

export default function ContextualDocumentUpload({
  sectionContext,
  sectionTitle,
  selectedYear,
  data,
  onChange,
  allowedFields
}: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  // Adoption modal state
  const [reviewDoc, setReviewDoc] = useState<TaxDocument | null>(null);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewAmount, setReviewAmount] = useState<number>(0);
  const [reviewFieldKey, setReviewFieldKey] = useState<string>('');
  const [reviewDate, setReviewDate] = useState<string>('');
  const [reviewEmployer, setReviewEmployer] = useState<string>('');
  const [reviewMonth, setReviewMonth] = useState<number>(1);
  const [reviewIncomeType, setReviewIncomeType] = useState<'certificate' | 'monthly'>('certificate');

  // Multi-value split toggle
  const [enableMultiSplit, setEnableMultiSplit] = useState(false);
  const [multiSplitItems, setMultiSplitItems] = useState<Array<{ label: string; fieldKey: string; amount: number }>>([]);

  // Preview modal
  const [previewDoc, setPreviewDoc] = useState<TaxDocument | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Identify documents relevant to this section
  const sectionDocs = (data.documents || []).filter(doc => {
    if (doc.taxYear !== selectedYear) return false;
    if (doc.sectionContext === sectionContext) return true;
    // Check if any entries in this section reference this doc
    const hasLinkedEntry = (data.entries || []).some(e => e.documentId === doc.id);
    if (hasLinkedEntry && sectionContext === 'expenses') return true;
    if (hasLinkedEntry && sectionContext === 'household') return true;
    if (hasLinkedEntry && sectionContext === 'insurance') return true;
    if (hasLinkedEntry && sectionContext === 'extraordinary') return true;

    // Income checks
    if (sectionContext === 'income') {
      const hasSlip = (data.monthlyPayslips || []).some(s => s.documentId === doc.id);
      const hasCert = (data.annualTaxCertificates || []).some(c => c.documentId === doc.id);
      if (hasSlip || hasCert || doc.category === 'lohnsteuerbescheinigung' || doc.category === 'gehaltsabrechnung') {
        return true;
      }
    }
    return false;
  });

  const handleFiles = async (files: FileList) => {
    setIsProcessing(true);
    setUploadError(null);

    try {
      const fileArray = Array.from(files);
      let currentData = { ...data };

      for (const file of fileArray) {
        // Read file to base64
        const base64String = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Fehler beim Lesen der Datei'));
          reader.readAsDataURL(file);
        });

        // Check if document already exists to avoid duplicate file storage (Requirement 4)
        const existingDocs = currentData.documents || [];
        let targetDoc = existingDocs.find(
          d => d.fileName === file.name && d.taxYear === selectedYear
        );

        if (!targetDoc) {
          // Create new unique TaxDocument
          targetDoc = {
            id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
            taxYear: selectedYear,
            title: file.name.replace(/\.[^/.]+$/, ''),
            category: 'sonstige',
            sectionContext,
            fileName: file.name,
            fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
            uploadDate: new Date().toISOString().split('T')[0],
            mimeType: file.type || 'application/pdf',
            imageBase64: base64String,
            status: 'neu',
            taxNotes: `Hochgeladen im Bereich ${sectionTitle}.`
          };

          currentData = {
            ...currentData,
            documents: [targetDoc, ...existingDocs],
            lastModified: new Date().toISOString()
          };
        }

        // Call offline local analysis
        const res = await fetch('/api/analyze-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            sectionContext
          })
        });

        if (res.ok) {
          const ocrResult = await res.json();
          targetDoc = {
            ...targetDoc,
            title: ocrResult.documentTitle || targetDoc.title,
            category: (ocrResult.detectedCategory as DocumentCategory) || targetDoc.category,
            extractedData: ocrResult.extractedData,
            confidence: ocrResult.confidence,
            taxNotes: ocrResult.taxNotes || targetDoc.taxNotes,
            status: 'geprüft'
          };

          // Update in documents list
          currentData = {
            ...currentData,
            documents: currentData.documents.map(d => d.id === targetDoc!.id ? targetDoc! : d),
            lastModified: new Date().toISOString()
          };
        }

        // Open adoption modal for the uploaded document
        openAdoptionModal(targetDoc);
      }

      onChange(currentData);
    } catch (err: any) {
      console.error(err);
      setUploadError(err.message || 'Fehler beim Hochladen oder Analysieren des Belegs.');
    } finally {
      setIsProcessing(false);
    }
  };

  const openAdoptionModal = (doc: TaxDocument) => {
    setReviewDoc(doc);
    setReviewTitle(doc.title || doc.fileName);
    setReviewAmount(doc.extractedData?.amount || 0);
    setReviewDate(doc.extractedData?.date || doc.uploadDate || new Date().toISOString().split('T')[0]);
    setReviewEmployer(doc.extractedData?.partnerOrCompany || 'Arbeitgeber');
    setReviewMonth(doc.extractedData?.month || 1);

    // Default target field based on allowed fields or OCR targetField
    const detectedField = doc.extractedData?.targetField;
    const match = allowedFields.find(f => f.key === detectedField);
    setReviewFieldKey(match ? match.key : (allowedFields[0]?.key || ''));

    if (sectionContext === 'income') {
      setReviewIncomeType(doc.category === 'gehaltsabrechnung' ? 'monthly' : 'certificate');
    }

    // If multi-values are suggested
    if (doc.extractedData?.multipleValues && doc.extractedData.multipleValues.length > 0) {
      setMultiSplitItems(doc.extractedData.multipleValues.map(v => ({
        label: v.label,
        fieldKey: v.targetField,
        amount: v.amount
      })));
      setEnableMultiSplit(false);
    } else {
      setMultiSplitItems([]);
      setEnableMultiSplit(false);
    }
  };

  const confirmAdoption = () => {
    if (!reviewDoc) return;

    let updatedEntries = [...(data.entries || [])];
    let updatedCerts = [...(data.annualTaxCertificates || [])];
    let updatedSlips = [...(data.monthlyPayslips || [])];
    let updatedSources = { ...(data.sources || {}) };
    let linkedFieldsList: string[] = [];

    if (sectionContext === 'income') {
      if (reviewIncomeType === 'certificate') {
        // Create or update AnnualWageTaxCertificate
        const certIdx = updatedCerts.findIndex(c => c.documentId === reviewDoc.id || c.employer.toLowerCase() === reviewEmployer.toLowerCase());
        const certData: AnnualWageTaxCertificate = {
          id: certIdx >= 0 ? updatedCerts[certIdx].id : `cert-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          employer: reviewEmployer.trim() || 'Hauptarbeitgeber',
          taxYear: selectedYear,
          employmentPeriodStart: `01.01.${selectedYear}`,
          employmentPeriodEnd: `31.12.${selectedYear}`,
          grossSalary: reviewAmount,
          wageTax: Math.round(reviewAmount * 0.16),
          solidaritySurcharge: 0,
          churchTax: 0,
          socialSecurityPension: Math.round(reviewAmount * 0.093),
          socialSecurityHealth: Math.round(reviewAmount * 0.08),
          socialSecurityCare: Math.round(reviewAmount * 0.022),
          socialSecurityUnemployment: Math.round(reviewAmount * 0.013),
          documentId: reviewDoc.id,
          documentName: reviewDoc.fileName,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        if (certIdx >= 0) {
          updatedCerts[certIdx] = certData;
        } else {
          updatedCerts.push(certData);
        }
        linkedFieldsList.push('income.grossSalary', 'income.wageTax');
      } else {
        // Create or update MonthlyPayslip
        const slipIdx = updatedSlips.findIndex(s => s.documentId === reviewDoc.id && s.month === reviewMonth);
        const slipData: MonthlyPayslip = {
          id: slipIdx >= 0 ? updatedSlips[slipIdx].id : `slip-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          employer: reviewEmployer.trim() || 'Arbeitgeber',
          month: reviewMonth,
          grossSalary: reviewAmount,
          wageTax: Math.round(reviewAmount * 0.15),
          solidaritySurcharge: 0,
          churchTax: 0,
          socialSecurityPension: Math.round(reviewAmount * 0.093),
          socialSecurityHealth: Math.round(reviewAmount * 0.08),
          socialSecurityCare: Math.round(reviewAmount * 0.022),
          socialSecurityUnemployment: Math.round(reviewAmount * 0.013),
          documentId: reviewDoc.id,
          documentName: reviewDoc.fileName,
          taxYear: selectedYear,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        if (slipIdx >= 0) {
          updatedSlips[slipIdx] = slipData;
        } else {
          updatedSlips.push(slipData);
        }
        linkedFieldsList.push(`income.monthlyPayslips.${reviewMonth}`);
      }
    } else {
      // Create TaxEntry / TaxEntries
      if (enableMultiSplit && multiSplitItems.length > 0) {
        // Multi-Field Linking from a single document without duplicate storage
        multiSplitItems.forEach((item, idx) => {
          const fieldDef = allowedFields.find(f => f.key === item.fieldKey);
          const cat = (fieldDef?.defaultCategory as TaxEntryCategory) || 'other';
          
          updatedEntries.push({
            id: `entry-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
            title: `${item.label} (${reviewTitle})`,
            amount: item.amount,
            date: reviewDate,
            category: cat,
            description: `Aus Beleg ${reviewDoc.fileName}`,
            documentId: reviewDoc.id,
            documentName: reviewDoc.fileName,
            taxYear: selectedYear,
            sourceType: 'dokument',
            status: 'übernommen',
            isTaxDeductible: true,
            createdAt: new Date().toISOString()
          });

          linkedFieldsList.push(item.fieldKey);
        });
      } else {
        // Single Entry
        const selectedField = allowedFields.find(f => f.key === reviewFieldKey);
        const entryCategory = (selectedField?.defaultCategory as TaxEntryCategory) || 'other';

        // Check if an entry for this document already exists to avoid duplication
        const existingEntryIdx = updatedEntries.findIndex(e => e.documentId === reviewDoc.id && e.category === entryCategory);

        if (existingEntryIdx >= 0) {
          updatedEntries[existingEntryIdx] = {
            ...updatedEntries[existingEntryIdx],
            title: reviewTitle,
            amount: reviewAmount,
            date: reviewDate,
            category: entryCategory,
            updatedAt: new Date().toISOString()
          };
        } else {
          updatedEntries.push({
            id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            title: reviewTitle,
            amount: reviewAmount,
            date: reviewDate,
            category: entryCategory,
            description: `Erfasst im Bereich ${sectionTitle}`,
            documentId: reviewDoc.id,
            documentName: reviewDoc.fileName,
            taxYear: selectedYear,
            sourceType: 'dokument',
            status: 'übernommen',
            isTaxDeductible: true,
            createdAt: new Date().toISOString()
          });
        }
        linkedFieldsList.push(reviewFieldKey);
      }
    }

    // Sync section totals from updated entries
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

    // Recalculate authoritative income (rules: no double counting)
    const auth = calculateAuthoritativeIncome(updatedCerts, updatedSlips, data.income);

    const updatedIncome = {
      ...data.income,
      grossSalary: auth.grossSalary,
      wageTax: auth.wageTax,
      solidaritySurcharge: auth.solidaritySurcharge,
      churchTax: auth.churchTax
    };

    const updatedExpenses = {
      ...data.expenses,
      workEquipmentCost: equipmentSum > 0 ? equipmentSum : data.expenses.workEquipmentCost,
      trainingCosts: trainingSum > 0 ? trainingSum : data.expenses.trainingCosts,
      applicationCosts: applicationSum > 0 ? applicationSum : data.expenses.applicationCosts
    };

    const updatedHousehold = {
      ...data.household,
      handymanCosts: handymanSum > 0 ? handymanSum : data.household.handymanCosts,
      householdServicesCosts: servicesSum > 0 ? servicesSum : data.household.householdServicesCosts
    };

    const updatedInsurance = {
      ...data.insurance,
      healthInsuranceSelf: auth.socialSecurityHealth > 0 ? auth.socialSecurityHealth : (healthSum > 0 ? healthSum : data.insurance.healthInsuranceSelf),
      careInsuranceSelf: auth.socialSecurityCare > 0 ? auth.socialSecurityCare : (careSum > 0 ? careSum : data.insurance.careInsuranceSelf),
      pensionInsurance: auth.socialSecurityPension > 0 ? auth.socialSecurityPension : (pensionSum > 0 ? pensionSum : data.insurance.pensionInsurance),
      liabilityInsurance: liabilitySum > 0 ? liabilitySum : data.insurance.liabilityInsurance
    };

    const updatedExtraordinary = {
      ...data.extraordinary,
      medicalExpenses: medicalSum > 0 ? medicalSum : data.extraordinary.medicalExpenses
    };

    // Update document status and linked fields
    const updatedDocs = (data.documents || []).map(d => {
      if (d.id === reviewDoc.id) {
        return {
          ...d,
          status: 'übernommen' as const,
          linkedFields: Array.from(new Set([...(d.linkedFields || []), ...linkedFieldsList])),
          extractedData: {
            ...d.extractedData,
            amount: reviewAmount,
            targetField: reviewFieldKey
          }
        };
      }
      return d;
    });

    // Update sources
    linkedFieldsList.forEach(fieldKey => {
      updatedSources[fieldKey] = {
        fieldKey,
        category: sectionTitle,
        label: reviewTitle,
        amount: reviewAmount,
        sourceType: 'dokument',
        documentId: reviewDoc.id,
        documentName: reviewDoc.fileName,
        captureDate: new Date().toISOString().split('T')[0],
        status: 'übernommen',
        lastModified: new Date().toISOString()
      };
    });

    onChange({
      ...data,
      documents: updatedDocs,
      entries: updatedEntries,
      annualTaxCertificates: updatedCerts,
      monthlyPayslips: updatedSlips,
      income: updatedIncome,
      expenses: updatedExpenses,
      insurance: updatedInsurance,
      household: updatedHousehold,
      extraordinary: updatedExtraordinary,
      sources: updatedSources,
      lastModified: new Date().toISOString()
    });

    setReviewDoc(null);
  };

  const handleUnlinkDocument = (docId: string) => {
    // Unlink entries, payslips, or certificates without deleting the original file
    const updatedEntries = (data.entries || []).map(e => {
      if (e.documentId === docId) {
        return { ...e, documentId: undefined, documentName: undefined, sourceType: 'manuell' as const };
      }
      return e;
    });

    const updatedCerts = (data.annualTaxCertificates || []).map(c => {
      if (c.documentId === docId) {
        return { ...c, documentId: undefined, documentName: undefined };
      }
      return c;
    });

    const updatedSlips = (data.monthlyPayslips || []).map(s => {
      if (s.documentId === docId) {
        return { ...s, documentId: undefined, documentName: undefined };
      }
      return s;
    });

    const updatedDocs = (data.documents || []).map(d => {
      if (d.id === docId) {
        return { ...d, status: 'geprüft' as const, linkedFields: [] };
      }
      return d;
    });

    onChange({
      ...data,
      entries: updatedEntries,
      annualTaxCertificates: updatedCerts,
      monthlyPayslips: updatedSlips,
      documents: updatedDocs,
      lastModified: new Date().toISOString()
    });
  };

  const handleDeleteDocument = (docId: string) => {
    if (!confirm('Möchten Sie diesen Beleg wirklich aus der Datenbank entfernen?')) return;
    const updatedDocs = (data.documents || []).filter(d => d.id !== docId);
    handleUnlinkDocument(docId);
    onChange({
      ...data,
      documents: updatedDocs,
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/90 space-y-4">
      {/* Header with expand/collapse */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <Paperclip className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">
              Belege für {sectionTitle} ({sectionDocs.length})
            </h4>
            <p className="text-[11px] text-slate-400">
              Laden Sie Rechnungen oder Bescheinigungen direkt hier hoch – SteuerPilot ordnet sie automatisch zu.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Beleg hochladen</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => e.target.files && handleFiles(e.target.files)}
        multiple
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
      />

      {isExpanded && (
        <div className="space-y-4">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 ${
              isDragging
                ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
                : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/50'
            }`}
          >
            {isProcessing ? (
              <div className="flex items-center space-x-2 text-blue-600 font-bold text-xs py-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Dokument wird lokal analysiert und Steuerfeldern zugeordnet...</span>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs">
                  <span className="font-bold text-slate-800">Dateien hierhin ziehen</span>
                  <span className="text-slate-500"> oder klicken zum Auswählen</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  PDF, JPG, PNG • Automatische Zuordnung zum Steuerjahr {selectedYear} & Bereich {sectionTitle}
                </p>
              </>
            )}
          </div>

          {uploadError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* List of Attached Documents in this Section */}
          {sectionDocs.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Zugeordnete Belege ({sectionDocs.length})
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {sectionDocs.map((doc) => {
                  const isAdopted = doc.status === 'übernommen';
                  return (
                    <div
                      key={doc.id}
                      className="p-3 rounded-2xl border border-slate-100 hover:border-blue-200 bg-slate-50/70 transition flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center space-x-2.5 overflow-hidden">
                        <div className="p-2 bg-white rounded-xl text-blue-600 border border-slate-100 shadow-xs shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="overflow-hidden">
                          <h5 className="font-bold text-slate-800 truncate" title={doc.title || doc.fileName}>
                            {doc.title || doc.fileName}
                          </h5>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                            <span>{doc.fileSize}</span>
                            <span>•</span>
                            <span className={`px-1.5 py-0.2 rounded font-semibold ${
                              isAdopted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {isAdopted ? 'Übernommen' : 'Neu'}
                            </span>
                            {doc.extractedData?.amount ? (
                              <span className="font-bold text-slate-700">
                                {doc.extractedData.amount.toLocaleString('de-DE')} €
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAdoptionModal(doc)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg transition"
                          title="Werte zuordnen / bearbeiten"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg transition"
                          title="Vorschau"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnlinkDocument(doc.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                          title="Verknüpfung lösen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* REVIEW & ADOPTION MODAL (Erkannte Werte zuordnen)                          */}
      {/* ========================================================================= */}
      {reviewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Belegwerten Steuerfeld zuordnen</h3>
                  <p className="text-[11px] text-slate-400">{reviewDoc.fileName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewDoc(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {reviewDoc.taxNotes && (
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-blue-900 text-[11px] leading-relaxed">
                  ℹ️ {reviewDoc.taxNotes}
                </div>
              )}

              {/* Title & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bezeichnung *</label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Erkannter Betrag (€) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={reviewAmount || ''}
                    onChange={(e) => setReviewAmount(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Section-specific targeting */}
              {sectionContext === 'income' ? (
                <div className="space-y-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div>
                    <label className="block font-bold text-slate-800 mb-2">Art des Einkommensnachweises:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewIncomeType('certificate')}
                        className={`p-3 rounded-xl border text-left font-bold transition flex items-center space-x-2 ${
                          reviewIncomeType === 'certificate'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>Lohnsteuerbescheinigung (Jahreswert)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewIncomeType('monthly')}
                        className={`p-3 rounded-xl border text-left font-bold transition flex items-center space-x-2 ${
                          reviewIncomeType === 'monthly'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>Monatliche Gehaltsabrechnung</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Arbeitgeber:</label>
                      <input
                        type="text"
                        value={reviewEmployer}
                        onChange={(e) => setReviewEmployer(e.target.value)}
                        placeholder="Firma Muster GmbH"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {reviewIncomeType === 'monthly' && (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Monat zuordnen:</label>
                        <select
                          value={reviewMonth}
                          onChange={(e) => setReviewMonth(parseInt(e.target.value, 10))}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {MONTH_NAMES_DE.map((m, idx) => (
                            <option key={idx + 1} value={idx + 1}>
                              {idx + 1}. {m} {selectedYear}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Steuerfeld / Kategorie:</label>
                  <select
                    value={reviewFieldKey}
                    onChange={(e) => setReviewFieldKey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {allowedFields.map(f => (
                      <option key={f.key} value={f.key}>{f.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Requirement 4: Multi-Field Linking from a single document */}
              {sectionContext !== 'income' && multiSplitItems.length > 0 && (
                <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100 space-y-3">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableMultiSplit}
                      onChange={(e) => setEnableMultiSplit(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-indigo-300 focus:ring-indigo-500"
                    />
                    <span className="font-bold text-indigo-950 text-xs">
                      Mehrere Angaben aus diesem Beleg aufteilen (Multi-Feld-Verknüpfung)
                    </span>
                  </label>

                  {enableMultiSplit && (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] text-slate-500">
                        Der Beleg wird nur einmal gespeichert, aber mit den einzelnen Steuerfeldern verknüpft:
                      </p>
                      {multiSplitItems.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-indigo-100">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) => {
                              const updated = [...multiSplitItems];
                              updated[idx].label = e.target.value;
                              setMultiSplitItems(updated);
                            }}
                            className="flex-1 font-semibold text-slate-800 border-none bg-transparent focus:outline-none text-xs"
                          />
                          <select
                            value={item.fieldKey}
                            onChange={(e) => {
                              const updated = [...multiSplitItems];
                              updated[idx].fieldKey = e.target.value;
                              setMultiSplitItems(updated);
                            }}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold"
                          >
                            {allowedFields.map(f => (
                              <option key={f.key} value={f.key}>{f.label}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            value={item.amount || ''}
                            onChange={(e) => {
                              const updated = [...multiSplitItems];
                              updated[idx].amount = parseFloat(e.target.value) || 0;
                              setMultiSplitItems(updated);
                            }}
                            className="w-20 font-black text-right bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
                          />
                          <span className="text-slate-400 font-bold">€</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReviewDoc(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={confirmAdoption}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Als Steuerposten übernehmen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PREVIEW MODAL                                                             */}
      {/* ========================================================================= */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{previewDoc.title || previewDoc.fileName}</h3>
                <p className="text-xs text-slate-400">{previewDoc.fileSize} • Steuerjahr {previewDoc.taxYear}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 min-h-[220px] flex items-center justify-center border border-slate-200/80">
              {previewDoc.imageBase64 && previewDoc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.imageBase64}
                  alt={previewDoc.title}
                  className="max-h-[350px] max-w-full rounded-xl object-contain shadow-md"
                />
              ) : (
                <div className="text-center space-y-2 text-slate-400">
                  <FileText className="w-16 h-16 mx-auto text-blue-500/70" />
                  <p className="font-bold text-slate-700 text-sm">{previewDoc.fileName}</p>
                  <p className="text-xs text-slate-400">Lokal archiviert im Windows AppData-Dokumentenordner.</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
