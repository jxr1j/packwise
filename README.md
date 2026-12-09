# Packwise

Packlisten-App als PWA: Vorlagen kombinieren, Mengen automatisch berechnen, mit einer Hand abhaken.
Alle Daten bleiben lokal auf dem Gerät (IndexedDB). Kein Konto, kein Server.

**App:** https://jxr1j.github.io/packwise/

## Installieren
- **iPhone (Safari):** Teilen → «Zum Home-Bildschirm».
- **Android (Chrome):** Menü → «App installieren».

## Entwicklung
```bash
npm install
npm run dev      # lokaler Server
npm test         # Unit-Tests (Vitest)
npm run build    # Produktions-Build nach dist/
```

Deployment: jeder Push auf `main` baut und veröffentlicht via GitHub Actions auf GitHub Pages
(Einstellungen → Pages → Source: «GitHub Actions»).

## Datenquellen
- Ortssuche & Wetter: [Open-Meteo](https://open-meteo.com/) (ohne API-Schlüssel)
- Wechselkurse: [Frankfurter](https://frankfurter.dev/) (Referenzkurse der EZB)
- Steckertypen: siehe `src/data/plugTypes.ts`
- Landeswährungen: Paket [`country-to-currency`](https://github.com/thiagodp/country-to-currency)
