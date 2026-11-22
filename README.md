# toernzeit.ch

Statische Seite ohne Build-Schritt (wie timber-frame). Deploy über Netlify direkt aus `main`.

- `index.html` – Startseite
- `bilder/` – optimierte JPGs der Startseite
- `schrift/` – Archivo, selbst gehostet
- `sardinien-korsika-2027/` – Törnseite, unverändert von timber-frame.ch übernommen

Neuen Törn im Countdown eintragen: in `js/start.js` die Liste `toerns` ergänzen.

## Sicherheit

- `_headers` setzt die Sicherheits-Header (Content-Security-Policy u. a.). Keine Inline-Skripte in den HTML-Seiten: JavaScript gehört in `js/` bzw. `admin/admin.js`, sonst blockiert es der Browser.
- `js/toern.js` gilt für alle Törnseiten; welcher Törn gemeint ist, steht im Attribut `data-toern` des Script-Tags.
- Neue externe Quellen (Bilder, Einbettungen) müssen in `_headers` freigegeben werden.

## Reservationssystem

- `netlify/functions/` – drei Funktionen: `plaetze` (öffentlich, freie Plätze), `reservieren` (öffentlich, neue Reservation), `admin` (passwortgeschützt)
- `netlify/lib/store.mjs` – Törn-Liste mit Kapazität (hier neue Törns eintragen) und Zugriff auf Netlify Blobs
- `admin/` – Verwaltungsseite unter toernzeit.ch/admin/
- Daten liegen in Netlify Blobs (Store «reservationen»), nicht im Repo

Einmalig in Netlify einrichten:
1. Project configuration → Environment variables → `ADMIN_PASSWORD` setzen
2. Forms → Form detection aktivieren; nach dem nächsten Deploy unter Forms → reservation → Notifications eine E-Mail-Benachrichtigung anlegen
