# Lohnsteuer-Engine (Brutto → Netto)

Die Rechen-Engine hinter [bruttonettorechners.de](https://bruttonettorechners.de/): Sie berechnet aus dem Bruttogehalt das Nettogehalt – Lohnsteuer, Solidaritätszuschlag, Kirchensteuer sowie Kranken-, Pflege-, Renten- und Arbeitslosenversicherung.

- **Lohnsteuer nach dem BMF-Programmablaufplan (PAP) 2026**, gerechnet mit Dezimalarithmetik (BigInt) und gerundet wie im PAP
- **2027 vorläufig** nach dem BMF-Entwurf – die Werte können sich bis zur endgültigen Fassung noch ändern
- Steuerklassen 1 bis 6, Kinderfreibeträge, Kirchensteuer je Bundesland, Sachsen-Sonderregel in der Pflegeversicherung
- Minijob, Midijob (Übergangsbereich) und Werkstudenten
- Netto → Brutto, Einmalzahlungen (z. B. Weihnachtsgeld) und Einkommensteuer nach Grund- oder Splittingtarif

Wie wir rechnen und woher die Werte stammen: **[So rechnen wir](https://bruttonettorechners.de/so-rechnen-wir/)**

## Nutzung

Im Browser stellt `engine.js` das Objekt `BNR` bereit, in Node.js wird es exportiert:

```js
const BNR = require('./engine.js');

const r = BNR.calculate({ year: 2026, brutto: 3000, stkl: 1, kirche: false, kinder: 0, land: 'NW' });
console.log(r.netto); // 2054.42
```

Weitere Funktionen: `BNR.bruttoForNetto(netto, optionen)`, `BNR.einmalzahlung(optionen)` und `BNR.einkommensteuer(zvE, jahr, splitting)`.

## Tests

```sh
npm test
```

Die Tests halten die aktuellen Ergebnisse fest und prüfen Grundregeln (z. B. Netto = Brutto − Steuern − Abgaben).

## Rechner online

[Brutto-Netto-Rechner](https://bruttonettorechners.de/) · [Brutto-Netto-Rechner 2027](https://bruttonettorechners.de/brutto-netto-rechner-2027/) · [Netto-Brutto-Rechner](https://bruttonettorechners.de/netto-brutto-rechner/) · [Steuerklassenrechner](https://bruttonettorechners.de/steuerklassen-rechner/) · [Midijob-Rechner](https://bruttonettorechners.de/midijob-rechner/)

## Hinweis

Alle Angaben ohne Gewähr. Die Engine ersetzt keine Steuer- oder Rechtsberatung.

## Lizenz

[MIT](LICENSE)
