import { calculateWerbungskosten, getEntriesCategorySum } from '../src/utils/taxCalculations';
import { TaxEntry, ExpensesData } from '../src/types/tax';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`✓ ${message}`);
}

console.log('--- TEST 1: Mehrere Einträge in derselben Kategorie erfassen ---');
const entries: TaxEntry[] = [
  {
    id: 'e1',
    title: 'ThinkPad Laptop',
    amount: 1200,
    category: 'workEquipment',
    date: '2024-03-15',
    taxYear: '2024',
    sourceType: 'manuell',
    status: 'geprüft',
    createdAt: '2024-03-15T10:00:00Z'
  },
  {
    id: 'e2',
    title: '4K Monitor',
    amount: 450,
    category: 'workEquipment',
    date: '2024-04-10',
    taxYear: '2024',
    sourceType: 'manuell',
    status: 'geprüft',
    createdAt: '2024-04-10T10:00:00Z'
  },
  {
    id: 'e3',
    title: 'Fachliteratur TypeScript & React',
    amount: 150,
    category: 'workEquipment',
    date: '2024-05-20',
    taxYear: '2024',
    sourceType: 'dokument',
    documentId: 'doc-book-1',
    documentName: 'rechnung_fachbuch.pdf',
    status: 'übernommen',
    createdAt: '2024-05-20T10:00:00Z'
  }
];

const equipmentSum = getEntriesCategorySum(entries, 'workEquipment');
assert(equipmentSum === 1800, `Summe Arbeitsmittel beträgt 1.800 € (1200 + 450 + 150), erhalten: ${equipmentSum} €`);

console.log('\n--- TEST 2: Mehrere Handwerkerrechnungen separat erfassen ---');
const handymanEntries: TaxEntry[] = [
  {
    id: 'h1',
    title: 'Malerbetrieb Schmidt - Wohnzimmer',
    amount: 800,
    category: 'handyman',
    date: '2024-06-01',
    documentId: 'doc-maler',
    documentName: 'rechnung_maler.pdf',
    taxYear: '2024',
    sourceType: 'dokument',
    status: 'übernommen',
    createdAt: '2024-06-01T10:00:00Z'
  },
  {
    id: 'h2',
    title: 'Elektro Müller - Schaltschrank',
    amount: 600,
    category: 'handyman',
    date: '2024-07-15',
    documentId: 'doc-elektro',
    documentName: 'rechnung_elektro.pdf',
    taxYear: '2024',
    sourceType: 'dokument',
    status: 'übernommen',
    createdAt: '2024-07-15T10:00:00Z'
  },
  {
    id: 'h3',
    title: 'Sanitär Meier - Rohrerneuerung',
    amount: 1100,
    category: 'handyman',
    date: '2024-09-02',
    documentId: 'doc-sanitaer',
    documentName: 'rechnung_sanitaer.pdf',
    taxYear: '2024',
    sourceType: 'dokument',
    status: 'übernommen',
    createdAt: '2024-09-02T10:00:00Z'
  }
];

const handymanSum = getEntriesCategorySum(handymanEntries, 'handyman');
assert(handymanSum === 2500, `Summe Handwerkerleistungen beträgt 2.500 € (800 + 600 + 1100), erhalten: ${handymanSum} €`);
const directBonus = Math.min(1200, Math.round(handymanSum * 0.20));
assert(directBonus === 500, `Handwerker-Bonus beträgt 500 € (20% von 2.500 €, gedeckelt bei 1.200 €), erhalten: ${directBonus} €`);

console.log('\n--- TEST 3: Eintrag bearbeiten und löschen ---');
// Edit entry h1 amount from 800 to 900
const updatedHandymanEntries = handymanEntries.map(e => e.id === 'h1' ? { ...e, amount: 900 } : e);
const updatedSum = getEntriesCategorySum(updatedHandymanEntries, 'handyman');
assert(updatedSum === 2600, `Bearbeitete Summe beträgt 2.600 € (900 + 600 + 1100), erhalten: ${updatedSum} €`);

// Delete entry h2 (600 €)
const afterDelete = updatedHandymanEntries.filter(e => e.id !== 'h2');
assert(afterDelete.length === 2, 'Nach dem Löschen verbleiben genau 2 Einträge');
const sumAfterDelete = getEntriesCategorySum(afterDelete, 'handyman');
assert(sumAfterDelete === 2000, `Summe nach Löschen beträgt 2.000 € (900 + 1100), erhalten: ${sumAfterDelete} €`);

console.log('\n--- TEST 4: Integration in Steuerberechnung ohne Doppelzählung ---');
const emptyExp: ExpensesData = {
  commuteKilometers: 0,
  commuteDays: 0,
  usePublicTransit: false,
  publicTransitCost: 0,
  homeOfficeDays: 0,
  workEquipmentCost: 0,
  applicationCosts: 0,
  trainingCosts: 0,
  professionalAssociationDues: 0
};

// Entries sum: 1.800 € (workEquipment)
const wkResult = calculateWerbungskosten(emptyExp, '2024', 45000, entries);
assert(wkResult.totalActual === 1800, `Tatsächliche Werbungskosten aus Einträgen sind 1.800 €, erhalten: ${wkResult.totalActual} €`);
assert(wkResult.effectiveDeduction === 1800, 'Berücksichtigter Abzug übersteigt den Pauschbetrag (1.230 €) und beträgt genau 1.800 €');
assert(wkResult.usedPauschbetrag === false, 'Tatsächliche Kosten greifen (keine Vermischung mit Pauschbetrag)');

console.log('\nAlle Tests für Auftrag 6 (Mehrfacheinträge & Dokumentenverknüpfung) erfolgreich bestanden!');
