# FiSi Quiz-Arena · Version 1

Lernquiz für Fachinformatiker Systemintegration: allein üben oder live gegen die Klasse.

## Dateien
- `index.html` – Aufbau der Seite
- `style.css` – Design
- `app.js` – Spiellogik, Anmeldung, Live-Modus, Musik, Moderator Byte
- `questions.js` – Fragenkatalog (Netzwerk, IT-Systeme, IT-Sicherheit, WiSo)

## Neue Fragen ergänzen
In `questions.js` eine Zeile nach diesem Muster einfügen:
{id:'n16',t:'netz',q:'Frage?',o:['A','B','C','D'],c:0,e:'Erklärung'},
`t` ist das Thema (netz, sys, sec, wiso), `c` die Nummer der richtigen Antwort (0 bis 3). Die Reihenfolge der Antworten wird im Spiel automatisch gemischt.
