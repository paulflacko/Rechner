# Rechner

Einheiten-Umrechner, Elektrotechnik-Rechner, Kostenrechner und Fachrechner für Handwerk und Technik.

> Die Rechner sind Hilfsmittel und ersetzen keine Normen (z. B. DIN VDE) und keine Fachplanung.

**Läuft komplett im Browser** – als installierbare App (PWA) auch offline nutzbar. Eingaben und Dateien verlassen das Gerät nicht.

- Live: https://paulflacko.github.io/Rechner/
- Planung: [ROADMAP.md](ROADMAP.md)

## Entwicklung

```bash
npm install
npm run dev      # lokaler Entwicklungsserver
npm test         # Tests
npm run build    # Produktions-Build nach dist/
```

Deployment: Jeder Push auf `main` wird per GitHub Actions auf GitHub Pages veröffentlicht.
