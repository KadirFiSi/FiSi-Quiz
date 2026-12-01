export const MATCH=[
{id:'m1',t:'netz',q:'Verbinde jeden Dienst mit seinem Standardport.',p:[['HTTP','80'],['HTTPS','443'],['SSH','22'],['DNS','53'],['SMTP','25'],['RDP','3389']]},
{id:'m2',t:'netz',q:'Verbinde das Gerät bzw. Protokoll mit seiner OSI-Schicht.',p:[['Hub / Repeater','Schicht 1'],['Switch','Schicht 2'],['Router','Schicht 3'],['TCP / UDP','Schicht 4'],['HTTP','Schicht 7']]},
{id:'m3',t:'sys',q:'Verbinde das RAID-Level mit seiner Eigenschaft.',p:[['RAID 0','Striping ohne Ausfallsicherheit'],['RAID 1','Spiegelung auf zwei Platten'],['RAID 5','Verteilte Parität, mind. 3 Platten'],['RAID 6','Doppelte Parität, mind. 4 Platten'],['RAID 10','Gespiegelte Stripes, mind. 4 Platten']]},
{id:'m4',t:'pm',q:'Verbinde das EPK-Symbol mit seiner Bedeutung.',p:[['Sechseck','Ereignis'],['Abgerundetes Rechteck','Funktion'],['Kreis mit XOR','Genau ein Pfad wird gewählt'],['Kreis mit ∧','Alle Pfade werden durchlaufen'],['Oval mit Strich','Organisationseinheit'],['Rechteck','Informationsobjekt']]},
{id:'m5',t:'pm',q:'Verbinde die Netzplan-Abkürzung mit ihrer Bedeutung.',p:[['FAZ','Frühester Anfangszeitpunkt'],['FEZ','Frühester Endzeitpunkt'],['SAZ','Spätester Anfangszeitpunkt'],['SEZ','Spätester Endzeitpunkt'],['GP','SAZ − FAZ'],['FP','FAZ Nachfolger − FEZ']]},
{id:'m6',t:'uml',q:'Verbinde das UML-Zeichen mit seiner Bedeutung.',p:[['+','public'],['−','private'],['#','protected'],['Gefüllte Raute','Komposition'],['Leere Raute','Aggregation'],['Leeres Dreieck','Vererbung']]},
{id:'m7',t:'db',q:'Verbinde den SQL-Befehl mit seinem Zweck.',p:[['SELECT','Daten abfragen'],['INSERT INTO','Datensatz hinzufügen'],['UPDATE','Datensatz ändern'],['DELETE','Datensatz löschen'],['CREATE TABLE','Tabelle anlegen'],['ALTER TABLE','Tabellenstruktur ändern']]},
{id:'m8',t:'db',q:'Verbinde die Normalform mit ihrer Bedingung.',p:[['1. Normalform','Nur atomare Werte'],['2. Normalform','Voll abhängig vom ganzen Schlüssel'],['3. Normalform','Keine transitiven Abhängigkeiten']]},
{id:'m9',t:'pm',q:'Verbinde die Organisationsform mit ihrer Beschreibung.',p:[['Einliniensystem','Jeder hat genau einen Vorgesetzten'],['Mehrliniensystem','Mehrere Vorgesetzte, kurze Wege'],['Stabliniensystem','Beratende Stellen ohne Weisungsrecht'],['Matrixorganisation','Fach- und Projektleitung kreuzen sich']]},
{id:'m10',t:'sec',q:'Verbinde die Kontrollmaßnahme mit dem Beispiel.',p:[['Zutrittskontrolle','Chipkarte an der Serverraumtür'],['Zugangskontrolle','Anmeldung mit Passwort und MFA'],['Zugriffskontrolle','NTFS-Rechte auf einen Ordner'],['Weitergabekontrolle','Verschlüsselte E-Mail'],['Verfügbarkeitskontrolle','Backup und USV']]},
{id:'m11',t:'lf2',q:'Verbinde die Komponente mit ihrer Aufgabe.',p:[['CPU','Führt Befehle aus und rechnet'],['GPU','Berechnet Bilddaten'],['RAM','Flüchtiger Arbeitsspeicher'],['SSD','Nicht-flüchtiger Flash-Speicher'],['Netzteil','Wandelt Wechsel- in Gleichstrom'],['Mainboard','Verbindet alle Komponenten']]},
{id:'m12',t:'lf2',q:'Verbinde den Anschluss mit seinem Einsatz.',p:[['24-Pin-ATX','Hauptstrom fürs Mainboard'],['8-Pin-EPS','Strom für die CPU'],['PCIe-Stromstecker','Zusatzstrom für die Grafikkarte'],['SATA-Strom','Festplatten und SSDs'],['M.2','Steckplatz für NVMe-SSDs']]},
{id:'m13',t:'wiso',q:'Verbinde die Sozialversicherung mit ihrem Träger.',p:[['Krankenversicherung','Krankenkasse'],['Rentenversicherung','Deutsche Rentenversicherung'],['Arbeitslosenversicherung','Bundesagentur für Arbeit'],['Unfallversicherung','Berufsgenossenschaft'],['Pflegeversicherung','Pflegekasse']]},
{id:'m14',t:'sec',q:'Verbinde den Angriff mit der passenden Schutzmaßnahme.',p:[['Phishing','Mitarbeiter schulen'],['Ransomware','Offline-Backups'],['Brute Force','Kontosperre und MFA'],['Abhören im WLAN','WPA3 verwenden'],['Bekannte Sicherheitslücken','Updates einspielen']]}];
export const ORDER=[
{id:'o1',t:'netz',q:'Bring den DHCP-Ablauf in die richtige Reihenfolge.',i:['Discover','Offer','Request','Acknowledge']},
{id:'o2',t:'lf2',q:'Bring den Befehlszyklus der CPU in die richtige Reihenfolge.',i:['Fetch (Holen)','Decode (Dekodieren)','Execute (Ausführen)','Write-Back (Zurückschreiben)']},
{id:'o3',t:'wiso',q:'Bring die Bezugskalkulation in die richtige Reihenfolge.',i:['Listeneinkaufspreis','− Liefererrabatt','= Zieleinkaufspreis','− Liefererskonto','= Bareinkaufspreis','+ Bezugskosten','= Bezugspreis']},
{id:'o4',t:'pm',q:'Bring die Projektphasen in die richtige Reihenfolge.',i:['Projektinitiierung','Ist-Analyse','Soll-Konzept','Planung','Umsetzung','Test und Kontrolle','Übergabe und Abschluss']},
{id:'o5',t:'db',q:'In welcher Reihenfolge schreibt man die Teile einer SQL-Abfrage?',i:['SELECT','FROM','WHERE','GROUP BY','HAVING','ORDER BY']},
{id:'o6',t:'db',q:'Bring die Phasen des Datenbankentwurfs in die richtige Reihenfolge.',i:['Anforderungsanalyse','Konzeptioneller Entwurf','Logischer Entwurf','Entwurf der Verteilung im Netz','Physischer Entwurf','Test und Validation','Anwendung und Wartung']},
{id:'o7',t:'netz',q:'Bring die OSI-Schichten von unten nach oben in die richtige Reihenfolge.',i:['Bitübertragung','Sicherung','Vermittlung','Transport','Sitzung','Darstellung','Anwendung']},
{id:'o8',t:'pm',epk:true,q:'Modelliere die EPK zur Wareneingangsprüfung: Bring Ereignisse und Funktionen in die richtige Reihenfolge.',i:['E:Ware ist eingetroffen','F:Sicht- und Belegkontrolle durchführen','E:Kontrolle ist ohne Mangel','F:Ware genau prüfen','E:Ware ist geprüft','F:Ware einlagern','E:Ware ist eingelagert']},
{id:'o9',t:'pm',epk:true,q:'Modelliere die EPK zur Serviceanfrage: Bring Ereignisse und Funktionen in die richtige Reihenfolge.',i:['E:Anfrage ist eingegangen','F:Anfrage sichern','E:Anfrage ist gesichert','F:Anfrage bearbeiten','E:Anfrage ist gelöst','F:Mitarbeiter informieren','E:Mitarbeiter ist informiert','F:Ticket schließen','E:Ticket ist geschlossen']},
{id:'o10',t:'uml',q:'Bring den Ablauf eines Aktivitätsdiagramms „Geld abheben“ in die richtige Reihenfolge.',i:['Startknoten','Karte einstecken','PIN eingeben','Verzweigung: PIN korrekt?','Betrag wählen','Geld ausgeben','Endknoten']}];
export const MARK=[
{id:'k1',t:'netz',q:'Markiere alle privaten IPv4-Adressen.',i:['10.4.2.1','172.16.8.9','172.32.0.1','192.168.178.20','8.8.4.4','169.254.1.1'],c:[0,1,3]},
{id:'k2',t:'pm',q:'Vorgänge: A (30 T.), B (40, nach A), C (15, nach A), D (30, nach A), E (5, nach C und D), F (5, nach B und E), G (10, nach F). Markiere alle Vorgänge auf dem kritischen Pfad.',i:['A','B','C','D','E','F','G'],c:[0,1,5,6]},
{id:'k3',t:'lf2',q:'Markiere alle flüchtigen Speicher.',i:['RAM','CPU-Cache','VRAM','SSD','HDD','USB-Stick'],c:[0,1,2]},
{id:'k4',t:'lf2',q:'Markiere alle reinen Eingabegeräte.',i:['Tastatur','Maus','Scanner','Mikrofon','Monitor','Drucker','Lautsprecher'],c:[0,1,2,3]},
{id:'k5',t:'db',q:'Markiere alle DML-Befehle.',i:['SELECT','INSERT','UPDATE','DELETE','CREATE TABLE','ALTER TABLE','DROP TABLE'],c:[0,1,2,3]},
{id:'k6',t:'sec',q:'Markiere alle technischen Maßnahmen (die anderen sind organisatorisch).',i:['Firewall','Festplattenverschlüsselung','Automatisches Backup','Passwortrichtlinie','Mitarbeiterschulung','Clean-Desk-Regel'],c:[0,1,2]},
{id:'k7',t:'pm',q:'Markiere alle Merkmale eines Projekts.',i:['Einmaligkeit','Zeitliche Begrenzung','Klares Ziel','Begrenzte Ressourcen','Routineaufgabe','Unbegrenzte Laufzeit'],c:[0,1,2,3]},
{id:'k8',t:'sec',q:'Markiere alle asymmetrischen Verfahren.',i:['RSA','ECC','Diffie-Hellman','AES','DES','3DES'],c:[0,1,2]},
{id:'k9',t:'uml',q:'Markiere alle Elemente, die in ein Use-Case-Diagramm gehören.',i:['Akteur','Systemgrenze','«include»','«extend»','Startknoten','Primärschlüssel'],c:[0,1,2,3]},
{id:'k10',t:'wiso',q:'Markiere alle Zweige der gesetzlichen Sozialversicherung.',i:['Krankenversicherung','Pflegeversicherung','Rentenversicherung','Arbeitslosenversicherung','Unfallversicherung','Haftpflichtversicherung','Hausratversicherung'],c:[0,1,2,3,4]},
{id:'k11',t:'sys',q:'Markiere alle Hypervisoren vom Typ 1.',i:['VMware ESXi','Microsoft Hyper-V','Proxmox VE','VirtualBox','VMware Workstation'],c:[0,1,2]}];
const TEMPLATES=[
 {n:['A','B','C','D','E','F'],pre:{B:['A'],C:['A'],D:['B'],E:['C'],F:['D','E']}},
 {n:['A','B','C','D','E','F','G'],pre:{B:['A'],C:['A'],D:['A'],E:['B','C'],F:['D'],G:['E','F']}},
 {n:['A','B','C','D','E','F'],pre:{B:['A'],C:['A'],D:['B','C'],E:['C'],F:['D','E']}}];
const NAMES=['Ist-Analyse','Soll-Konzept','Hardware bestellen','Server einrichten','Clients einrichten','Netzwerk verkabeln','Test und Übergabe'];
export function makeNetzplan(rand=Math.random){
 const T=TEMPLATES[Math.floor(rand()*TEMPLATES.length)],v={};
 T.n.forEach((k,i)=>v[k]={k,name:NAMES[i],d:2+Math.floor(rand()*7),pre:T.pre[k]||[],suc:[]});
 T.n.forEach(k=>v[k].pre.forEach(p=>v[p].suc.push(k)));
 T.n.forEach(k=>{const x=v[k];x.faz=x.pre.length?Math.max(...x.pre.map(p=>v[p].fez)):0;x.fez=x.faz+x.d;});
 const end=Math.max(...T.n.map(k=>v[k].fez));
 [...T.n].reverse().forEach(k=>{const x=v[k];x.sez=x.suc.length?Math.min(...x.suc.map(s=>v[s].saz)):end;x.saz=x.sez-x.d;x.gp=x.saz-x.faz;});
 const lvl={};T.n.forEach(k=>{lvl[k]=v[k].pre.length?Math.max(...v[k].pre.map(p=>lvl[p]))+1:0;});
 return {id:'np',t:'pm',type:'netz',q:'Berechne den Netzplan: Trag FAZ, FEZ, SAZ, SEZ und den Gesamtpuffer ein und markiere den kritischen Pfad.',nodes:T.n.map(k=>({...v[k],lvl:lvl[k]})),end};
}
