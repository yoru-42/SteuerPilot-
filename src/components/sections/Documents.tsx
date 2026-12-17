import React, { useState, useRef } from 'react';
import { TaxYear, YearTaxData, TaxDocument, DocumentCategory } from '../../types/tax';
import { 
  FolderOpen, 
  Upload, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  Trash2, 
  Eye, 
  AlertCircle,
  Loader2,
  Check,
  ShieldAlert,
  ShieldCheck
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
  'insurance.healthInsuranceSelf': 'Versicherung: Krankenversicherung',
  'insurance.careInsuranceSelf': 'Versicherung: Pflegeversicherung',
  'insurance.pensionInsurance': 'Versicherung: Rentenversicherung',
  'insurance.liabilityInsurance': 'Versicherung: Haftpflichtversicherung',
  'household.handymanCosts': 'Haushalt: Handwerkerkosten (§ 35a)',
  'household.householdServicesCosts': 'Haushalt: Haushaltsnahe Dienstleistungen',
  'extraordinary.medicalExpenses': 'Außergewöhnliche Belastungen: Krankheitskosten',
  'expenses.trainingCosts': 'Werbungskosten: Fortbildung'
};

export default function DocumentsSection({ selectedYear, data, onChange }: Props) {
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [reviewingDoc, setReviewingDoc] = useState<TaxDocument | null>(null);
  const [consentDoc, setConsentDoc] = useState<TaxDocument | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Process files (multi-file support, strictly local storage first)
  const handleFiles = (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    let updatedDocs = [...data.documents];

    fileArray.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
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

  const startAiAnalysisWithConsent = (doc: TaxDocument) => {
    setConsentDoc(doc);
  };

  const executeAiAnalysis = async (doc: TaxDocument) => {
    setConsentDoc(null);
    if (!doc.imageBase64) return;
    setAnalyzingId(doc.id);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: doc.imageBase64,
          mimeType: doc.mimeType,
          fileName: doc.fileName,
          explicitConsent: true
        })
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Fehler bei der Server-Analyse');
      }

      const aiResult = await res.json();

      const updatedDocs = data.documents.map((d) => {
        if (d.id === doc.id) {
          return {
            ...d,
            title: aiResult.documentTitle || d.title,
            category: (aiResult.detectedCategory as DocumentCategory) || 'sonstige',
            extractedData: aiResult.extractedData,
            confidence: aiResult.confidence,
            taxNotes: (d.taxNotes ? d.taxNotes + ' ' : '') + (aiResult.taxNotes || ''),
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
      setErrorMsg(err.message || 'KI-Analyse fehlgeschlagen.');
    } finally {
      setAnalyzingId(null);
    }
  };

  const confirmAdoptData = (doc: TaxDocument, targetFieldOverride?: string, correctedAmount?: number) => {
    const field = targetFieldOverride || doc.extractedData?.targetField;
    const amount = correctedAmount !== undefined ? correctedAmount : (doc.extractedData?.amount || 0);

    let updatedIncome = { ...data.income };
    let updatedExpenses = { ...data.expenses };
    let updatedInsurance = { ...data.insurance };
    let updatedHousehold = { ...data.household };
    let updatedExtraordinary = { ...data.extraordinary };

    if (field === 'income.grossSalary') updatedIncome.grossSalary += amount;
    else if (field === 'income.wageTax') updatedIncome.wageTax += amount;
    else if (field === 'income.otherIncome') updatedIncome.otherIncome += amount;
    else if (field === 'insurance.healthInsuranceSelf') updatedInsurance.healthInsuranceSelf += amount;
    else if (field === 'insurance.careInsuranceSelf') updatedInsurance.careInsuranceSelf += amount;
    else if (field === 'insurance.pensionInsurance') updatedInsurance.pensionInsurance += amount;
    else if (field === 'insurance.liabilityInsurance') updatedInsurance.liabilityInsurance += amount;
    else if (field === 'household.handymanCosts') updatedHousehold.handymanCosts += amount;
    else if (field === 'household.householdServicesCosts') updatedHousehold.householdServicesCosts += amount;
    else if (field === 'extraordinary.medicalExpenses') updatedExtraordinary.medicalExpenses += amount;
    else if (field === 'expenses.trainingCosts') updatedExpenses.trainingCosts += amount;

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

    onChange({
      ...data,
      income: updatedIncome,
      expenses: updatedExpenses,
      insurance: updatedInsurance,
      household: updatedHousehold,
      extraordinary: updatedExtraordinary,
      documents: updatedDocs,
      lastModified: new Date().toISOString()
    });

    setReviewingDoc(null);
  };

  const deleteDocument = (id: string) => {
    onChange({
      ...data,
      documents: data.documents.filter(d => d.id !== id),
      lastModified: new Date().toISOString()
    });
  };

  return (
    <div className="p-8 space-y-8 animate-fadeIn max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-2">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Dokumentenarchiv & Lokaler Speicher</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Zentrale Dokumentenverwaltung ({selectedYear})</h2>
          <p className="text-xs text-slate-500 mt-1">
            Belege werden standardmäßig rein lokal im AppData-Verzeichnis gespeichert. Eine KI-Analyse findet nur nach Ihrer ausdrücklichen Zustimmung statt.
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
        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
          <Upload className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800">Dateien hierher ziehen oder klicken</h3>
          <p className="text-xs text-slate-500 mt-0.5">Unterstützt PDF, JPG, JPEG, PNG • Lokale Speicherung im Belegordner</p>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
        <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <span>Lokales Belegarchiv Steuerjahr {selectedYear} ({data.documents.length})</span>
        </h3>

        {data.documents.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-semibold text-slate-600">Keine Dokumente für das Steuerjahr {selectedYear} hinterlegt</p>
            <p className="text-xs mt-1">Laden Sie oben Belege hoch, um sie sicher lokal zu speichern.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.documents.map((doc) => (
              <div
                key={doc.id}
                className="p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition bg-slate-50/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="flex items-start space-x-3.5">
                  <div className="p-3 bg-blue-100/70 text-blue-700 rounded-xl mt-0.5">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-800 text-sm">{doc.title}</h4>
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
                      <span>Analysiere mit KI...</span>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => startAiAnalysisWithConsent(doc)}
                        className="flex items-center space-x-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition"
                        title="Optionale KI-Texterkennung starten"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>KI-Analyse (Opt-in)</span>
                      </button>

                      <button
                        onClick={() => setReviewingDoc(doc)}
                        className="flex items-center space-x-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Prüfen</span>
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
        )}
      </div>

      {/* AI Consent Modal (Datenschutz & Opt-in) */}
      {consentDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-6 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-white/10 rounded-xl">
                  <ShieldCheck className="w-6 h-6 text-blue-200" />
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold">Datenschutz & Einwilligung</span>
                  <h3 className="text-lg font-bold">Übertragung an KI-Dienst (Gemini)</h3>
                </div>
              </div>
              <button onClick={() => setConsentDoc(null)} className="text-blue-200 hover:text-white">✕</button>
            </div>

            <div className="p-6 space-y-4 text-slate-700 text-sm">
              <p className="leading-relaxed">
                Standardmäßig werden alle Dokumente und Steuerdaten ausschließlich lokal auf Ihrem Computer gespeichert.
              </p>
              <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 space-y-2 text-xs text-blue-900">
                <span className="font-bold block">Folgende Daten werden für die Texterkennung übertragen:</span>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Dateiname: <strong>{consentDoc.fileName}</strong></li>
                  <li>Inhalt / Bilddatei des Belegs zum Zweck der OCR-Extrahierung.</li>
                </ul>
              </div>
              <p className="text-xs text-slate-500">
                Ohne Ihre ausdrückliche Zustimmung findet keine Übertragung an externe Dienste statt. Sie können die Analyse jederzeit abbrechen und den Beleg manuell erfassen.
              </p>
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end space-x-3">
              <button
                onClick={() => setConsentDoc(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                Abbrechen
              </button>
              <button
                onClick={() => executeAiAnalysis(consentDoc)}
                className="flex items-center space-x-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>Zustimmen & KI-Analyse starten</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
              <Sparkles className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold">Prüf- und Bestätigungsfunktion</span>
              <h3 className="text-lg font-bold">Erkannte Belegdaten prüfen</h3>
            </div>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">✕</button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <p className="text-xs text-slate-600">
            Bitte überprüfen Sie die von der KI extrahierten Daten. Werte werden erst nach Ihrer ausdrücklichen Bestätigung in die Steuererklärung übernommen.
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
                {Math.round((document.confidence || 0.9) * 100)}% Sicherheit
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
