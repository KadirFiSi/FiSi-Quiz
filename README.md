# FiSi Quiz-Arena · Version 2

Lernquiz für Fachinformatiker Systemintegration: allein üben oder live gegen die Klasse.

## Inhalt
- 348 Quizfragen: LF 2 Hardware (aus den Fragenkatalogen der Schule), Netzwerk, IT-Systeme, LF 4 IT-Sicherheit, Projektmanagement, UML, Datenbanken und SQL, WiSo
- 14 Verbinde-Aufgaben, 10 Reihenfolge- und EPK-Aufgaben, 11 Markier-Aufgaben
- Netzplan-Rechner mit zufällig erzeugten Netzplänen (nur im Modus „Allein üben“)

## Dateien
- index.html, style.css: Aufbau und Design
- app.js: Spiellogik
- questions.js: Quizfragen
- tasks.js: Verbinden, Reihenfolge, Markieren, Netzplan

## Neue Quizfrage ergänzen (questions.js)
{id:'x1',t:'netz',q:'Frage?',o:['A','B','C','D'],c:0,e:'Erklärung'},
Themen: lf2, netz, sys, sec, pm, uml, db, wiso. c = Nummer der richtigen Antwort (0 bis 3).
