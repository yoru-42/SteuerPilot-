import React, { useState } from 'react';
import { TaxYear, YearTaxData, TaxDocument } from '../../types/tax';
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
  Check
} from 'lucide-react';

interface Props {
  selectedYear: TaxYear;
  data: YearTaxData;
  onChange: (updated: YearTaxData) => void;
}

export default function DocumentsSection({ selectedYear, data, onChange }: Props) {
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [reviewingDoc, setReviewingDoc] = useState<TaxDocument | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();

    reader.onload = async (uploadEvent) => {
      const base64String = uploadEvent.target?.result as string;
      const newDocId = `doc-${Date.now()}`;

      const newDoc: TaxDocument = {
        id: newDocId,
        taxYear: selectedYear,
        title: file.name.replace(/\.[^/.]+$/, ''),
        category: 'bruttoLohn',
        fileName: file.name,
        fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        uploadDate: new Date().toISOString().split('T')[0],
        mimeType: file.type || 'image/png',
        imageBase64: base64String,
        status: 'neu'
      };

      const updatedDocs = [newDoc, ...data.documents];
      onChange({
        ...data,
        documents: updatedDocs,
        lastModified: new Date().toISOString()
      });

      // Automatically trigger Gemini OCR analysis if it's an image or PDF
      await analyzeDocumentWithAI(newDoc);
    };

    reader.readAsDataURL(file);
  };

  const analyzeDocumentWithAI = async (doc: TaxDocument) => {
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
          category: doc.category
        })
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Fehler bei der Server-Analyse');
      }

      const aiResult = await res.json();

      // Update document with AI extracted data
      const updatedDocs = data.documents.map((d) => {
        if (d.id === doc.id) {
          return {
            ...d,
            title: aiResult.documentTitle || d.title,
            category: aiResult.detectedCategory || d.category,
            extractedData: aiResult.extractedData,
            confidence: aiResult.confidence,
            taxNotes: aiResult.taxNotes,
            status: 'geprüft' as const
          };
        }
        return d;
      });

      const updatedYearData = {
        ...data,
        documents: updatedDocs,
        lastModified: new Date().toISOString()
      };

      onChange(updatedYearData);

      // Open review modal for confirmation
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

  const confirmAdoptData = (doc: TaxDocument) => {
    if (!doc.extractedData) return;
    const amount = doc.extractedData.amount || 0;

    let updatedIncome = { ...data.income };
    let updatedHousehold = { ...data.household };

    if (doc.category === 'bruttoLohn') {
      updatedIncome.grossSalary += amount;
    } else if (doc.category === 'lohnsteuer') {
      updatedIncome.wageTax += amount;
    } else if (doc.category === 'handwerker') {
      updatedHousehold.handymanCosts += amount;
    }

    const updatedDocs = data.documents.map(d => {
      if (d.id === doc.id) {
        return { ...d, status: 'übernommen' as const };
      }
      return d;
    });

    onChange({
      ...data,
      income: updatedIncome,
      household: updatedHousehold,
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
            <span>Dokumentenarchiv & KI-OCR</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900">Zentrale Dokumentenverwaltung</h2>
          <p className="text-xs text-slate-500 mt-1">
            Laden Sie Belege (PDF, JPG, PNG) hoch. Die intelligente KI erkennt Beträge und Daten automatisch für Ihre Steuererklärung.
          </p>
        </div>

        <label className="flex items-center space-x-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-2xl shadow-md transition cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>Dokument hochladen</span>
          <input
            type="file"
            onChange={handleFileUpload}
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
          />
        </label>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Documents List */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
        <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <span>Hochgeladene Belege für Steuerjahr {selectedYear} ({data.documents.length})</span>
        </h3>

        {data.documents.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm font-semibold text-slate-600">Keine Dokumente für dieses Steuerjahr vorhanden</p>
            <p className="text-xs mt-1">Laden Sie oben Ihre Belege hoch, um die KI-gestützte Datenübernahme zu starten.</p>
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
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        doc.status === 'übernommen' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : doc.status === 'geprüft' 
                          ? 'bg-blue-100 text-blue-800' 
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
                        onClick={() => analyzeDocumentWithAI(doc)}
                        className="flex items-center space-x-1 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition"
                        title="KI-Analyse erneut ausführen"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>KI-Analyse</span>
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

      {/* Review Modal for AI Extracted Data */}
      {reviewingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-6 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-white/10 rounded-xl">
                  <Sparkles className="w-6 h-6 text-blue-200" />
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-blue-200 font-semibold">KI-Datenüberprüfung</span>
                  <h3 className="text-lg font-bold">Erkannte Belegdaten</h3>
                </div>
              </div>
              <button
                onClick={() => setReviewingDoc(null)}
                className="text-blue-200 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                WICHTIG: Automatisch erkannte Angaben müssen vor ihrer Übernahme in die Steuererklärung überprüft und bestätigt werden.
              </p>

              <div className="bg-slate-50 rounded-2xl p-4 space-y-3 border border-slate-200/60 text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Belegtitel:</span>
                  <span className="font-bold text-slate-800">{reviewingDoc.title}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500 font-medium">Kategorie:</span>
                  <span className="font-bold text-blue-600 uppercase text-xs px-2 py-0.5 bg-blue-50 rounded">
                    {reviewingDoc.category}
                  </span>
                </div>
                {reviewingDoc.extractedData?.amount !== undefined && (
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500 font-medium">Erkannter Betrag:</span>
                    <span className="font-black text-emerald-600 text-base">
                      {reviewingDoc.extractedData.amount.toLocaleString('de-DE')} €
                    </span>
                  </div>
                )}
                {reviewingDoc.extractedData?.partnerOrCompany && (
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500 font-medium">Aussteller / Firma:</span>
                    <span className="font-bold text-slate-800">{reviewingDoc.extractedData.partnerOrCompany}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">KI-Konfidenz:</span>
                  <span className="font-bold text-indigo-600">
                    {Math.round((reviewingDoc.confidence || 0.9) * 100)}%
                  </span>
                </div>
              </div>

              {reviewingDoc.taxNotes && (
                <div className="p-3 bg-blue-50 rounded-xl text-xs text-blue-800 font-medium">
                  💡 {reviewingDoc.taxNotes}
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-end space-x-3">
              <button
                onClick={() => setReviewingDoc(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition"
              >
                Abbrechen
              </button>
              {reviewingDoc.status !== 'übernommen' && (
                <button
                  onClick={() => confirmAdoptData(reviewingDoc)}
                  className="flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  <Check className="w-4 h-4" />
                  <span>Daten in Steuererklärung übernehmen</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
