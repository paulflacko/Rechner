# Roadmap – Rechner

Einheiten-Umrechner und Rechner für Beruf und Alltag: Elektrotechnik, Finanzen & Geldanlage, Haushalt, Mobilität, Bauen, Küche, Gesundheit, Mathe, IT und mehr. Läuft komplett im Browser (GitHub Pages, PWA, offline nutzbar).

> Hinweis: Die Rechner sind Hilfsmittel. Sie ersetzen keine Normen (z. B. DIN VDE), keine Fachplanung, keine Steuer- oder Anlageberatung.

Legende: `[x]` erledigt · `[ ]` offen · 🚧 in Arbeit

---

## Kategorien im Überblick

| Bereich | Kategorien |
|---|---|
| Beruf & Technik | Elektrotechnik · Photovoltaik & Speicher · Metall & Mechanik · Sanitär & Heizung · Bau & Handwerk · Kfz · IT & Netzwerk · Logistik |
| Geld | Finanzen & Geldanlage · Kredit & Immobilie · Steuern & Abgaben · Arbeit & Gehalt |
| Alltag | Alltag & Einkaufen · Datum & Zeit · Haushalt & Energie · Mobilität & Reisen · Küche & Backen · Wohnen & Garten · Gesundheit & Sport · Familie & Freizeit |
| Wissen | Mathematik & Geometrie · Statistik · Physik & Chemie · Foto & Medien |
| Umrechner | Mechanik & Raum · Energie & Wärme · Elektrische Größen · Licht & Schall · Digital · Alltagsmaße (Kleidung, Schuhe, Kochen, Papier) |

---

## v0.1 – Grundgerüst & MVP (Issue #1) ✅
- [x] Projekt-Setup: Vite + TypeScript, Vitest, Ordnerstruktur
- [x] Automatisches Deployment auf GitHub Pages per GitHub Actions
- [x] PWA: Manifest, Icons, Service Worker (offline)
- [x] **Datengetriebene Umrechner-Engine**: Einheiten als Daten (Faktor + Offset), neue Größe = neuer Eintrag
- [x] **Datengetriebene Formel-Engine**: Rechner als Daten (Eingaben, Einheiten, Berechnung, Hinweise)
- [x] Startseite mit Kategorien, globaler Suche und Favoriten
- [x] Erste Umrechner: Länge, Fläche, Volumen, Masse, Zeit, Geschwindigkeit, Temperatur, Druck, Energie, Leistung, Kraft, Drehmoment, Datenmenge
- [x] Elektrische Umrechner: Spannung, Strom, Widerstand, Ladung/Akkukapazität (C, mAh, Ah), Leiterquerschnitt (AWG ↔ mm²)
- [x] Erste Elektro-Rechner: Ohmsches Gesetz, Leistung (DC/1~/3~), Spannungsfall (1~/3~), Reihen-/Parallelschaltung von Widerständen, Akku Ah ↔ Wh
- [x] Unit-Tests mit Referenzwerten für alle Umrechnungen und Formeln
- [x] Dark Mode, Handy-taugliches Layout

## v0.2 – Finanzen, Geldanlage, Alltag, Datum & Zeit (Issue #3) ✅
**Engine**
- [x] Neue Eingabetypen: Datum, Uhrzeit
- [x] Ergebnisse als Text (z. B. „Produkt B ist günstiger“) und als Tabelle (z. B. Tilgungsplan, Sparplan pro Jahr)
- [x] Kategorien auf der Startseite in fester, sinnvoller Reihenfolge + Schnellnavigation (Kategorie-Chips)

**Finanzen & Geldanlage**
- [x] Sparplan & Zinseszins (Startkapital, Sparrate, Dynamik, Kosten/TER, Inflation, Jahrestabelle)
- [x] Sparziel: nötige Sparrate für einen Zielbetrag
- [x] Entnahmeplan: Wie lange reicht das Geld? / Welche monatliche Entnahme ist möglich?
- [x] Rendite p. a. (CAGR) aus Anfangs- und Endwert
- [x] Inflation & Kaufkraft
- [x] Verdopplungszeit (exakt und 72er-Regel)
- [x] Aktie/ETF: Gewinn & Verlust mit Gebühren, Break-even
- [x] Dividendenrendite

**Kredit & Immobilie**
- [x] Annuitätendarlehen: Rate, Laufzeit, Restschuld nach Zinsbindung, Sondertilgung, Tilgungsplan
- [x] Effektivzins ↔ Nominalzins
- [x] Mietrendite (brutto/netto) und Kaufpreisfaktor

**Steuern & Abgaben**
- [x] Abgeltungsteuer: Sparerpauschbetrag, Soli, Kirchensteuer, Teilfreistellung (Stand 2026)
- [x] Mehrwertsteuer: brutto ↔ netto (19 %, 7 %, frei wählbar)

**Alltag & Einkaufen**
- [x] Prozentrechnung (Anteil, Prozentsatz, Veränderung, Auf-/Abschlag)
- [x] Rabatt & Skonto
- [x] Grundpreis-Vergleich: Welche Packung ist günstiger?
- [x] Dreisatz (proportional / antiproportional)
- [x] Rechnung teilen & Trinkgeld

**Arbeit & Gehalt**
- [x] Stundenlohn ↔ Monats-/Jahresgehalt
- [x] Arbeitszeit: Beginn, Ende, Pause → Dauer und Industrieminuten

**Datum & Zeit**
- [x] Tage zwischen zwei Daten (Kalendertage, Werktage Mo–Fr, Wochen)
- [x] Datum plus/minus Tage, Wochen, Monate
- [x] Alter & Wochentag

## v0.3 – Elektrotechnik ausbauen (Issue #6) ✅
- [x] Startseite mit großen Kategorie-Kacheln, eigene Seite je Kategorie, „Zurück“ führt zur Kategorie
- [x] Elektrotechnik aufgeteilt in 5 Kategorien: Elektroinstallation · Grundlagen · Elektronik & Bauteile · Motoren & Transformatoren · Photovoltaik & Akkus
- [x] Wechselstrom: Blindwiderstände, Impedanz, Resonanz, Blindleistungskompensation
- [x] Drehstrom: Stern/Dreieck, Strangwerte
- [x] Leitungen: Mindestquerschnitt nach Spannungsfall (mit Normquerschnitt), max. Länge bei ΔU
- [x] Schutzmaßnahmen: Abschaltbedingung LS-Schalter B/C/D (gemessen mit ⅔-Regel oder berechnet), Kurzschlussstrom
- [x] Motoren: Nennstrom, Drehzahl/Polpaare/Schlupf, Drehmoment, Anlaufstrom direkt/Stern-Dreieck
- [x] Transformator: Übersetzung, Nennströme, Ik über uk
- [x] Bauteile: Widerstands-Farbcode (4/5/6 Ringe), SMD-Code inkl. EIA-96, Kondensator-Code, E-Reihen (E6/E12/E24/E96)
- [x] LED-Vorwiderstand, Spannungsteiler (auch belastet), Kondensatoren/Spulen in Reihe/parallel, RC-Glied
- [x] Akkus: Laufzeit & Ladezeit
- [x] Beleuchtung: Leuchtenanzahl (Wirkungsgradverfahren)
- [x] Photovoltaik: Strangauslegung (Voc bei Kälte, Vmpp bei Hitze), Ertrag & Amortisation (auch Balkonkraftwerk)
- [ ] Später: Zellverschaltung von Akkupacks, Speichergröße für PV, Schmelzsicherungen (gG) bei der Abschaltbedingung

## v0.4 – Haushalt, Energie & Mobilität
- [ ] Stromkosten pro Gerät, Standby-Kosten, Tarifvergleich
- [ ] Gas: m³ ↔ kWh (Brennwert, Zustandszahl), Heizöl l ↔ kWh, Pellets/Holz kg ↔ kWh
- [ ] Heizkostenvergleich (Wärmepumpe mit JAZ, Gas, Öl, Pellets)
- [ ] Warmwasser: Kosten fürs Duschen/Baden, Wasser erwärmen (Wasserkocher-Zeit)
- [ ] Wasserverbrauch & -kosten
- [ ] Nebenkosten-Umlage nach Fläche/Personen
- [ ] Fahrtkosten & Spritverbrauch, Tankkosten, Fahrgemeinschaft teilen
- [ ] E-Auto: Ladekosten, Ladedauer, Reichweite, Gesamtkostenvergleich mit Verbrenner/Plug-in
- [ ] Fahrzeit & Durchschnittsgeschwindigkeit, Anhalteweg (Fahrschul-Faustformel)
- [ ] Reifengrößen-Vergleich & Tachoabweichung
- [ ] Reisen: Währung (Kurs eingeben), Zeitzonen-Differenz, Reisekosten pro Person

## v0.5 – Alle Einheiten
- [ ] Mechanik: Winkel, Frequenz/Drehzahl, Dichte, Beschleunigung, Durchfluss, Viskosität
- [ ] Wärme: Wärmeleitfähigkeit, U-Wert
- [ ] Elektrik/Magnetik: Leitwert, Kapazität, Induktivität, magn. Fluss, Flussdichte, Feldstärke, Pegel (dB, dBm, dBµV)
- [ ] Licht & Schall: Lichtstrom, Beleuchtungsstärke, Lichtstärke, Schallpegel
- [ ] Digital: Datenrate, Zahlensysteme (bin/oct/dec/hex), römische Zahlen
- [ ] Alltagsmaße: Kraftstoffverbrauch (l/100 km ↔ mpg), Papierformate, Rohrgrößen (Zoll ↔ DN), Küchenmaße (Tasse, EL, TL, oz), Kleidergrößen und Schuhgrößen (EU/US/UK)
- [ ] SI-Präfix-Umschalter für alle Größen

## v0.6 – Küche, Wohnen & Garten, Gesundheit & Sport
- [ ] Küche: Rezeptmengen skalieren, Backform umrechnen (rund ↔ eckig), Hefe frisch ↔ trocken, Garzeiten Backofen ↔ Heißluftfritteuse, Rezeptkosten pro Portion
- [ ] Wohnen: Wohnfläche (Räume), Wandfarbe, Tapetenrollen, Fliesen, Laminat/Parkett, Sockelleisten
- [ ] Bau: Estrich, Beton (m³ + Säcke), Mauersteine, Dämmung, Gefälle, Treppen, Dachneigung/Sparrenlänge, Aushub
- [ ] Garten: Pool-/Teichvolumen, Rasensaat & Dünger, Regenwassertank, Pflastersteine, Mulch/Kies/Erde in m³ und Säcken
- [ ] Gesundheit & Sport: Lauf-Pace & Zielzeit, Herzfrequenz-Trainingszonen, BMI (mit neutraler Einordnung), Flüssigkeitsbedarf (Richtwert)
- [ ] Familie & Freizeit: Taschengeld-/Haushaltsbudget, Kosten pro Nutzung (z. B. Abo), 3D-Druck-Kosten

## v0.7 – Mathe, Statistik, Physik, IT, Foto
- [ ] Geometrie: Flächen und Umfang (Kreis, Dreieck, Trapez …), Volumen und Oberfläche (Zylinder, Kugel, Kegel, Quader), Pythagoras, Winkelfunktionen
- [ ] Mathe: Bruchrechnung, Potenzen/Wurzeln, quadratische Gleichung, ggT/kgV, Primfaktoren, Runden
- [ ] Statistik: Mittelwert, Median, Modus, Standardabweichung, Spannweite
- [ ] Physik: Dichte, kinetische/potenzielle Energie, freier Fall, Hebel, Wärmemenge (c·m·ΔT), Gasgesetz, Gewitter-Entfernung
- [ ] IT: Subnetz-Rechner (IPv4/IPv6), Download-Dauer, Speicherbedarf Video (Bitrate), RAID-Kapazität, Passwort-Stärke (Entropie)
- [ ] Foto & Medien: Druckgröße ↔ Pixel ↔ DPI, Seitenverhältnis, Bildschirmdiagonale ↔ Breite/Höhe

## v0.8 – Andere Berufe
- [ ] Metall: Schnittgeschwindigkeit/Drehzahl, Kernlochbohrer, Gewindetabellen, Biegeverkürzung, Profilgewichte, ISO-Passungen
- [ ] Sanitär/Heizung: Rohrinhalt, Durchfluss/Fließgeschwindigkeit, Ausdehnungsgefäß, Heizlast (grob)
- [ ] Handwerk: Stundenverrechnungssatz, Angebotskalkulation, Materialaufschlag
- [ ] Kfz: Übersetzung, Hubraum
- [ ] Logistik: Volumengewicht, Palettenrechner, Ladungssicherung (grob)

## Später / Ideen
- [ ] Linting/Formatierung (ESLint, Prettier)
- [ ] Rechenweg anzeigen (Formel mit eingesetzten Werten)
- [ ] Diagramme (z. B. Vermögensentwicklung beim Sparplan)
- [ ] Ergebnisse teilen per Link (Eingaben in der URL, nur unkritische Werte)
- [ ] Verlauf der letzten Berechnungen
- [ ] Export als PDF (Berechnungsnachweis)
- [ ] Live-Wechselkurse (optional, z. B. EZB-Referenzkurse)
- [ ] Brutto-Netto-Gehaltsrechner (aufwendig: Lohnsteuer-Programmablaufplan, jährlich aktualisieren)
- [ ] Mehrsprachigkeit (DE/EN)

---

## Änderungsprotokoll
- 2026-12-10: Roadmap angelegt.
- 2026-12-10: v0.1 umgesetzt (PR zu Issue #1): Umrechner- und Formel-Engine, 18 Größen, 5 Elektro-Rechner, Suche, Favoriten, PWA, 26 Tests.
- 2026-12-10: Roadmap um Alltags-, Geld- und Wissenskategorien erweitert und neu sortiert (v0.2 = Finanzen, Alltag, Datum & Zeit).
- 2026-12-10: v0.2 umgesetzt (PR zu Issue #3): 23 neue Rechner in 6 neuen Kategorien, Datum-/Uhrzeit-Eingaben, Text- und Tabellenergebnisse, Kategorie-Navigation, 67 Tests.
- 2026-12-10: Startseite auf große Kategorie-Kacheln umgestellt (Kategorie → Werkzeuge → zurück).
- 2026-12-10: v0.3 umgesetzt (PR zu Issue #6): 19 neue Elektro-Rechner in 5 Elektro-Kategorien, 90 Tests.
