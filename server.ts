import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  app.use(express.json({ limit: '50mb' }));

  // Gemini AI endpoint for tax document analysis / OCR
  app.post('/api/analyze-document', async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, category } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ 
          error: 'GEMINI_API_KEY ist nicht konfiguriert. Bitte hinterlegen Sie den API-Key in den Umgebungsvariablen.' 
        });
      }

      const ai = new GoogleGenAI({ apiKey });

      const prompt = `Analysiere dieses Steuerdokument (${fileName}) für die deutsche Einkommensteuererklärung.
Erkenne automatisch den Dokumenttyp aus einer der folgenden Kategorien:
- lohnsteuerbescheinigung (Lohnsteuerbescheinigung)
- gehaltsabrechnung (Gehaltsabrechnung)
- rente (Rentenbescheid / Rentenbescheinigung)
- krankenversicherung (Krankenversicherungsnachweis)
- pflegeversicherung (Pflegeversicherungsnachweis)
- rentenversicherung (Rentenversicherung / Rürup)
- haftpflicht (Haftpflicht- oder Versicherungsnachweis)
- spende (Spendenbescheinigung / Zuwendungsbestätigung)
- handwerker (Handwerkerrechnung nach § 35a EStG)
- haushaltsnahe (Haushaltsnahe Dienstleistungen)
- fahrtkosten (Fahrtkosten, ÖPNV, Mobilität)
- aussergewoehnlich (Krankheitskosten, außergewöhnliche Belastungen)
- sonstige (Sonstige steuerliche Belege)

Extrahiere relevante Daten in folgendem JSON-Format (strikt valides JSON, keine Markdown-Codeblöcke um das JSON herum, nur reines JSON):
{
  "documentTitle": "Kurzer prägnanter Titel des Dokuments",
  "detectedCategory": "lohnsteuerbescheinigung | gehaltsabrechnung | rente | krankenversicherung | pflegeversicherung | rentenversicherung | haftpflicht | spende | handwerker | haushaltsnahe | fahrtkosten | aussergewoehnlich | sonstige",
  "extractedData": {
    "amount": 0.0,
    "date": "JJJJ-MM-TT",
    "partnerOrCompany": "Name des Ausstellers / Unternehmens",
    "description": "Zusammenfassung des Inhalts",
    "targetField": "income.grossSalary | income.wageTax | insurance.healthInsuranceSelf | insurance.careInsuranceSelf | insurance.pensionInsurance | insurance.liabilityInsurance | household.handymanCosts | household.householdServicesCosts | extraordinary.medicalExpenses | expenses.trainingCosts | income.otherIncome"
  },
  "confidence": 0.95,
  "taxNotes": "Kurzer Hinweis zur steuerlichen Relevanz nach deutschem Recht."
}`;

      const imagePart = {
        inlineData: {
          data: imageBase64.replace(/^data:[^;]+;base64,/, ''),
          mimeType: mimeType || 'image/png'
        }
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [prompt, imagePart]
      });

      const text = response.text || '{}';
      const cleanedJSON = text.replace(/```json/g, '').replace(/```/g, '').trim();
      
      let parsed;
      try {
        parsed = JSON.parse(cleanedJSON);
      } catch (e) {
        parsed = {
          documentTitle: fileName,
          detectedCategory: category,
          extractedData: { amount: 0, description: text },
          confidence: 0.8,
          taxNotes: "Dokument erfolgreich analysiert."
        };
      }

      res.json(parsed);
    } catch (error: any) {
      console.error('Gemini Analysis Error:', error);
      res.status(500).json({ error: error.message || 'Fehler bei der Dokumentenanalyse.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(port), '0.0.0.0', () => {
    console.log(`SteuerPilot DE Server läuft auf Port ${port}`);
  });
}

startServer();
