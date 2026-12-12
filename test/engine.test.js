'use strict';
// Regressionstests: halten die Ergebnisse der Engine fest (Stand Dezember 2026).
// Ändert sich ein Wert, muss das gegen den BMF-Programmablaufplan geprüft werden.
const test = require('node:test');
const assert = require('node:assert/strict');
const BNR = require('../engine.js');

const faelle = [
  // [Jahr, Brutto, Steuerklasse, Art, Lohnsteuer, Soli, KV, PV, RV, AV, Netto]
  [2026, 3000, 1, 'REGULAR', 293.08, 0, 262.5, 72, 279, 39, 2054.42],
  [2026, 3000, 3, 'REGULAR', 35.33, 0, 262.5, 72, 279, 39, 2312.17],
  [2026, 5000, 1, 'REGULAR', 782.41, 0, 437.5, 120, 465, 65, 3130.09],
  [2026, 1500, 1, 'MIDIJOB', 9.25, 0, 112.37, 31.68, 119.43, 16.69, 1210.58],
  [2027, 3000, 1, 'REGULAR', 282.5, 0, 262.5, 81, 279, 39, 2056],
  [2027, 5000, 1, 'REGULAR', 766.66, 0, 437.5, 135, 465, 65, 3130.84],
];

for (const [year, brutto, stkl, art, lst, soli, kv, pv, rv, av, netto] of faelle) {
  test(`${year}: ${brutto} € brutto, Steuerklasse ${stkl}`, () => {
    const r = BNR.calculate({ year, brutto, stkl });
    assert.equal(r.jobType, art);
    assert.equal(r.lohnsteuer, lst);
    assert.equal(r.soli, soli);
    assert.deepEqual([r.kv, r.pv, r.rv, r.av], [kv, pv, rv, av]);
    assert.equal(r.netto, netto);
  });
}

test('Netto = Brutto minus Steuern minus Sozialabgaben', () => {
  for (const brutto of [800, 2500, 4200, 9000]) {
    for (const stkl of [1, 2, 3, 4, 5, 6]) {
      const r = BNR.calculate({ year: 2026, brutto, stkl, kirche: true, kinder: 1 });
      const summe = Math.round((r.brutto - r.steuern - r.sozial) * 100) / 100;
      assert.equal(r.netto, summe);
    }
  }
});

test('Minijob: keine Abzüge ohne RV-Pflicht', () => {
  const r = BNR.calculate({ year: 2026, brutto: 500 });
  assert.equal(r.jobType, 'MINIJOB');
  assert.equal(r.netto, 500);
});

test('2027 ist als vorläufig markiert', () => {
  assert.equal(BNR.calculate({ year: 2027, brutto: 3000 }).isDraft, true);
  assert.equal(BNR.calculate({ year: 2026, brutto: 3000 }).isDraft, false);
});

test('bruttoForNetto findet das passende Brutto', () => {
  const r = BNR.bruttoForNetto(2500, { year: 2026, stkl: 1 });
  assert.ok(r.netto >= 2500 && r.netto < 2500.05);
});
