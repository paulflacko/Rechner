# Roadmap – Rechner

Einheiten-Umrechner, Elektrotechnik-Rechner, Kostenrechner und Fachrechner für Handwerk und Technik. Läuft komplett im Browser (GitHub Pages, PWA, offline nutzbar).

> Hinweis: Die Rechner sind Hilfsmittel. Sie ersetzen keine Normen (z. B. DIN VDE) und keine Fachplanung.

Legende: `[x]` erledigt · `[ ]` offen · 🚧 in Arbeit

---

## v0.1 – Grundgerüst & MVP (Issue #1)
- [ ] Projekt-Setup: Vite + TypeScript, Vitest, Ordnerstruktur
- [ ] Automatisches Deployment auf GitHub Pages per GitHub Actions
- [ ] PWA: Manifest, Icons, Service Worker (offline)
- [ ] **Datengetriebene Umrechner-Engine**: Einheiten als Daten (Faktor + Offset), neue Größe = neuer Eintrag
- [ ] **Datengetriebene Formel-Engine**: Rechner als Daten (Eingaben, Einheiten, Berechnung, Hinweise)
- [ ] Startseite mit Kategorien, globaler Suche und Favoriten
- [ ] Erste Umrechner: Länge, Fläche, Volumen, Masse, Zeit, Geschwindigkeit, Temperatur, Druck, Energie, Leistung, Kraft, Drehmoment, Datenmenge
- [ ] Elektrische Umrechner: Spannung, Strom, Widerstand, Ladung/Akkukapazität (Ah ↔ Wh), Leiterquerschnitt (AWG ↔ mm²)
- [ ] Erste Elektro-Rechner: Ohmsches Gesetz, Leistung (DC/1~/3~), Spannungsfall (1~/3~), Reihen-/Parallelschaltung von Widerständen
- [ ] Unit-Tests mit Referenzwerten für alle Umrechnungen und Formeln
- [ ] Dark Mode, Handy-taugliches Layout

## v0.2 – Elektrotechnik ausbauen
- [ ] Wechselstrom: Schein-/Wirk-/Blindleistung, cos φ, Impedanz, Resonanz
- [ ] Drehstrom: Stern/Dreieck, Strangwerte
- [ ] Leitungen: Mindestquerschnitt, Leitungswiderstand, max. Länge bei ΔU
- [ ] Schutzmaßnahmen: Abschaltbedingung (Zs ↔ Sicherung/Charakteristik), Kurzschlussstrom
- [ ] Motoren: Nennstrom, Drehzahl/Polpaare/Schlupf, Wirkungsgrad, Kompensation
- [ ] Transformator: Übersetzung, Nennströme, uk
- [ ] Bauteile: Widerstands-Farbcode, SMD-Code, Kondensator-Code, E-Reihen
- [ ] LED-Vorwiderstand, Spannungsteiler, Kondensator/Spule in Reihe/parallel
- [ ] Akkus/USV: Laufzeit, Ladezeit, Zellverschaltung
- [ ] Photovoltaik: Strangauslegung (Voc bei Kälte), Ertragsschätzung
- [ ] Beleuchtung: Leuchtenanzahl, lx ↔ lm

## v0.3 – Alle Einheiten
- [ ] Mechanik: Winkel, Frequenz/Drehzahl, Dichte, Beschleunigung, Durchfluss, Viskosität
- [ ] Wärme: Wärmeleitfähigkeit, U-Wert
- [ ] Elektrik/Magnetik: Leitwert, Kapazität, Induktivität, magn. Fluss, Flussdichte, Feldstärke, Pegel (dB, dBm, dBµV)
- [ ] Licht & Schall: Lichtstrom, Beleuchtungsstärke, Lichtstärke, Schallpegel
- [ ] Digital: Datenrate, Zahlensysteme (bin/oct/dec/hex)
- [ ] Sonstiges: Kraftstoffverbrauch, Papierformate, Rohrgrößen (Zoll ↔ DN), Küchenmaße
- [ ] SI-Präfix-Umschalter für alle Größen

## v0.4 – Kostenrechner
- [ ] Energie: Gerätekosten, Standby, Tarifvergleich, Heizkostenvergleich
- [ ] PV/Balkonkraftwerk/Speicher: Amortisation, Eigenverbrauch
- [ ] Mobilität: E-Auto vs. Plug-in vs. Verbrenner (Gesamtkosten), Ladekosten, Fahrtkosten
- [ ] Handwerk: Stundenverrechnungssatz, Angebotskalkulation, Materialaufschlag
- [ ] Finanzen: Brutto/Netto, Prozent, Rabatt/Skonto, Zinseszins, Kredit/Tilgungsplan, Inflation, Abschreibung
- [ ] Bau & Material: Farbe, Fliesen, Estrich, Beton, Dämmung, Tapete
- [ ] Hobby: 3D-Druck-Kosten, Rezeptkosten pro Portion

## v0.5 – Andere Berufe
- [ ] Metall: Schnittgeschwindigkeit/Drehzahl, Kernlochbohrer, Gewindetabellen, Biegeverkürzung, Profilgewichte, ISO-Passungen
- [ ] Sanitär/Heizung: Rohrinhalt, Durchfluss/Fließgeschwindigkeit, Ausdehnungsgefäß, Heizlast (grob)
- [ ] Bau: Gefälle, Treppen, Dachneigung/Sparrenlänge, Aushub
- [ ] Kfz: Reifengrößen, Übersetzung
- [ ] IT: Subnetz-Rechner (IPv4/IPv6), Download-Dauer, RAID-Kapazität
- [ ] Logistik: Volumengewicht, Palettenrechner
- [ ] Küche: Rezeptmengen skalieren, Garzeiten Backofen ↔ Heißluftfritteuse

## Später / Ideen
- [ ] Rechenweg anzeigen (Formel mit eingesetzten Werten)
- [ ] Ergebnisse teilen per Link (Eingaben in der URL, nur unkritische Werte)
- [ ] Verlauf der letzten Berechnungen
- [ ] Export als PDF (Berechnungsnachweis)
- [ ] Mehrsprachigkeit (DE/EN)

---

## Änderungsprotokoll
- 2026-12-10: Roadmap angelegt.
