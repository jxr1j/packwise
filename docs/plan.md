# Packwise – Design & Umsetzungsplan

Packlisten-PWA, lokal-first, einhändig bedienbar, deutsch, dunkles Design als Standard.
Kein Backend, kein Login, kein Teilen/Sync, keine Feiertage, kein ÖV, kein Foto-Import (gestrichen).

## Architektur
- Vite + React + TypeScript, Tailwind v4 (Farben als CSS-Variablen → Dunkel/Hell umschaltbar).
- Dexie 4 (IndexedDB) + `useLiveQuery` für reaktive UI. Alle Fachlogik als reine Funktionen in `src/logic/` (Vitest).
- HashRouter (GitHub Pages ohne 404-Trick), Base-Pfad `/packwise/`.
- vite-plugin-pwa (Workbox, Precache der App-Shell, Update-Hinweis). `navigator.storage.persist()`.
- Online-Daten (Wetter, Kurse) im Dexie-Cache mit `fetchedAt` → "Stand: …".

## Datenmodell (Dexie, Schema v1)
- `categories {id, name, order}` · `luggage {id, name, order}`
- `templates {id, name, createdAt}` · `templateItems {id, templateId, name, categoryId, rule, luggageId, lastMinute, order}`
- `trips {id, name, destination?, startDate, endDate, templateIds, status: active|archived, houseChecks[], dismissedSuggestions[], review?}`
- `tripItems {id, tripId, name, categoryId, quantity, rules[], manualQuantity, luggageId, lastMinute, packed, returnPacked, notNeeded, sourceTemplateIds[], addedManually, order}`
- `settings {key:'main', houseChecklist[], theme, lastBackupAt}` · `cache {key, data, fetchedAt}`

## Fachregeln (getestet)
- Nächte = Kalendertage zwischen Hin- und Rückreise, Tage = Nächte + 1.
- Mengenregel `{kind: fixed|perNight|nightsPlusOne|perDay, amount, max?}`; Ergebnis mind. 1, dann Maximum.
- Zusammenführen: Name normalisiert (trim, klein, Akzente/Mehrfach-Leerzeichen weg); höhere Menge gewinnt, Quellen-Vorlagen werden vereinigt.
- Wetter-Vorschläge mit Schwellen aus `src/config/weatherRules.ts`, nie automatisch hinzugefügt.
- Adapter: Heimat CH (Typ J); passt J nicht → "Reiseadapter Typ X"; Hinweis Euro-Stecker (C).
- Währung: Land → ISO-4217 (statisch), Kurs CHF via Frankfurter (EZB); nicht unterstützt → nur Name.
- Rückblick: "nicht gebraucht" → "aus Vorlage entfernen?", "gefehlt" → "zu Vorlage hinzufügen?".

## Stand
Alle Etappen umgesetzt (Foto-Import auf Wunsch gestrichen). Tests: `npm test` (Logik + IndexedDB-Integration).

## Etappen
1. Grundgerüst, PWA, Deployment-Workflow, Vorlagen, Kategorien, Reise erstellen, Mengen, Abhaken
2. Kurz vor Abfahrt, Haus-Checkliste, Rückreise-Check, Gepäckstücke-Ansicht
3. Ortssuche, Wetter + Vorschläge, Steckdosen, Währung, Zeit
4. Rückblick nach der Reise, Archiv (duplizieren, als Vorlage speichern)
5. Backup Export/Import, Feinschliff
