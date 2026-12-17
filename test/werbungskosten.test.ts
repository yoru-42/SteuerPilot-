import { calculateWerbungskosten, getArbeitnehmerPauschbetrag } from '../src/utils/taxCalculations';
import { ExpensesData } from '../src/types/tax';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`✓ ${message}`);
}

function createEmptyExpenses(): ExpensesData {
  return {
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
}

console.log('--- TEST 1: Gesetzlicher Pauschbetrag je Steuerjahr ---');
assert(getArbeitnehmerPauschbetrag('2021') === 1000, 'Pauschbetrag 2021 ist 1.000 €');
assert(getArbeitnehmerPauschbetrag('2022') === 1200, 'Pauschbetrag 2022 ist 1.200 €');
assert(getArbeitnehmerPauschbetrag('2024') === 1230, 'Pauschbetrag 2024 ist 1.230 €');
assert(getArbeitnehmerPauschbetrag('2025') === 1230, 'Pauschbetrag 2025 ist 1.230 €');

console.log('\n--- TEST 2: Fall A - Keine erfassten Werbungskosten ---');
const expA = createEmptyExpenses();
const resA = calculateWerbungskosten(expA, '2024', 45000);
assert(resA.totalActual === 0, 'Tatsächliche Werbungskosten sind genau 0 €');
assert(resA.pauschbetrag === 1230, 'Pauschbetrag beträgt 1.230 €');
assert(resA.effectiveDeduction === 1230, 'Berücksichtigter Abzug ist der Pauschbetrag (1.230 €)');
assert(resA.usedPauschbetrag === true, 'Pauschbetrag wird angewandt');

console.log('\n--- TEST 3: Fall B - Tatsächliche Kosten unter dem Pauschbetrag ---');
const expB = createEmptyExpenses();
expB.workEquipmentCost = 400;
expB.trainingCosts = 200; // Total actual: 600 €
const resB = calculateWerbungskosten(expB, '2024', 45000);
assert(resB.totalActual === 600, 'Tatsächliche Kosten betragen 600 €');
assert(resB.effectiveDeduction === 1230, 'Günstigerprüfung greift: Pauschbetrag 1.230 € wird abgezogen, nicht 600 € und nicht 1.830 €');
assert(resB.usedPauschbetrag === true, 'usedPauschbetrag ist true');

console.log('\n--- TEST 4: Fall C - Tatsächliche Kosten genau auf Höhe des Pauschbetrags ---');
const expC = createEmptyExpenses();
expC.workEquipmentCost = 1230; // Genau 1.230 €
const resC = calculateWerbungskosten(expC, '2024', 45000);
assert(resC.totalActual === 1230, 'Tatsächliche Kosten betragen exakt 1.230 €');
assert(resC.effectiveDeduction === 1230, 'Berücksichtigter Abzug ist genau 1.230 €');
assert(resC.usedPauschbetrag === false, 'Kosten entsprechen Pauschbetrag (keine Dopplung)');

console.log('\n--- TEST 5: Fall D - Tatsächliche Kosten über dem Pauschbetrag ---');
const expD = createEmptyExpenses();
// 30 km einfache Fahrt * 200 Tage:
// 20 km * 0.30 = 6 €, 10 km * 0.38 = 3.80 € -> 9.80 € * 200 = 1.960 €
expD.commuteKilometers = 30;
expD.commuteDays = 200;
expD.workEquipmentCost = 500;
const resD = calculateWerbungskosten(expD, '2024', 50000);
assert(resD.commuteCost === 1960, 'Fahrtkosten sind 1.960 €');
assert(resD.totalActual === 2460, 'Tatsächliche Gesamtkosten sind 2.460 € (1.960 + 500)');
assert(resD.effectiveDeduction === 2460, 'Berücksichtigter Abzug sind die tatsächlichen 2.460 € (nicht 1.230 €)');
assert(resD.usedPauschbetrag === false, 'Tatsächliche Werbungskosten greifen');

console.log('\n--- TEST 6: Ausschluss von Doppelabzügen ---');
assert(
  resD.effectiveDeduction !== resD.totalActual + resD.pauschbetrag,
  'Pauschbetrag und tatsächliche Kosten werden niemals zusätzlich addiert'
);
assert(
  resB.effectiveDeduction !== resB.pauschbetrag - resB.totalActual,
  'Pauschbetrag und tatsächliche Kosten werden niemals voneinander abgezogen'
);

console.log('\nAlle 6 Test-Szenarien für Werbungskosten erfolgreich bestanden!');
