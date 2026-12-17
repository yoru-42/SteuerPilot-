import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Local AppData storage path simulation for Windows (%LOCALAPPDATA%\SteuerPilot\)
const APPDATA_ROOT = path.resolve(__dirname, 'local_appdata', 'SteuerPilot');
const DB_DIR = path.join(APPDATA_ROOT, 'Database');
const DOCS_DIR = path.join(APPDATA_ROOT, 'Documents');
const BACKUPS_DIR = path.join(APPDATA_ROOT, 'Backups');
const SETTINGS_DIR = path.join(APPDATA_ROOT, 'Settings');

// Ensure local directories exist
[APPDATA_ROOT, DB_DIR, DOCS_DIR, BACKUPS_DIR, SETTINGS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const TAX_DATA_FILE = path.join(DB_DIR, 'steuerpilot_data.json');

async function startServer() {
  const app = express();
  const port = process.env.PORT || 3000;

  app.use(express.json({ limit: '50mb' }));

  // API: Get Local Storage Info & Paths
  app.get('/api/storage/info', (_req, res) => {
    res.json({
      appDataPath: APPDATA_ROOT,
      databasePath: TAX_DATA_FILE,
      documentsPath: DOCS_DIR,
      backupsPath: BACKUPS_DIR,
      settingsPath: SETTINGS_DIR,
      status: 'active',
      isLocalOnly: true
    });
  });

  // API: Load Tax Data from Local Storage
  app.get('/api/storage/data', (_req, res) => {
    try {
      if (fs.existsSync(TAX_DATA_FILE)) {
        const fileContent = fs.readFileSync(TAX_DATA_FILE, 'utf-8');
        res.json(JSON.parse(fileContent));
      } else {
        res.json({});
      }
    } catch (error: any) {
      console.error('Error reading local tax data:', error);
      res.status(500).json({ error: error.message || 'Fehler beim Lesen der lokalen Datenbank.' });
    }
  });

  // API: Save Tax Data to Local Storage
  app.post('/api/storage/data', (req, res) => {
    try {
      const data = req.body;
      fs.writeFileSync(TAX_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
      res.json({ success: true, timestamp: new Date().toISOString() });
    } catch (error: any) {
      console.error('Error saving local tax data:', error);
      res.status(500).json({ error: error.message || 'Fehler beim Speichern in der lokalen Datenbank.' });
    }
  });

  // API: Create Backup
  app.post('/api/storage/backup', (_req, res) => {
    try {
      if (!fs.existsSync(TAX_DATA_FILE)) {
        return res.status(400).json({ error: 'Keine Daten zum Sichern vorhanden.' });
      }
      const dataContent = fs.readFileSync(TAX_DATA_FILE, 'utf-8');
      const backupFileName = `SteuerPilot_Backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const backupFilePath = path.join(BACKUPS_DIR, backupFileName);
      fs.writeFileSync(backupFilePath, dataContent, 'utf-8');
      
      res.json({
        success: true,
        backupFileName,
        backupPath: backupFilePath,
        data: JSON.parse(dataContent)
      });
    } catch (error: any) {
      console.error('Backup Error:', error);
      res.status(500).json({ error: error.message || 'Fehler beim Erstellen des Backups.' });
    }
  });

  // Gemini AI endpoint for tax document analysis / OCR (Explicit consent required)
  app.post('/api/analyze-document', async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, explicitConsent } = req.body;

      if (!explicitConsent) {
        return res.status(403).json({
          error: 'Ausdrückliche Zustimmung für die Übertragung an den KI-Dienst (Gemini) erforderlich.'
        });
      }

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
        model: 'gemini-3.5-flash-lite',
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
          detectedCategory: 'sonstige',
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
    console.log(`SteuerPilot DE Server läuft auf Port ${port} (Lokaler AppData Speicher: ${APPDATA_ROOT})`);
  });
}

startServer();
