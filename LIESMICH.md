# Brausealarm

Schaumschlacht im Browser für bis zu vier Freunde. Eine Person öffnet einen Raum und gibt den sechsstelligen Code weiter. Die anderen öffnen dieselbe Seite und tippen ihn ein.

## Hochladen
Alle Dateien dieses Ordners zusammen auf einen Webspace mit https legen und `index.html` öffnen. Es braucht weder Datenbank noch Installation.

## Gut zu wissen
- Das Spiel läuft im Browser der Person, die den Raum geöffnet hat. Schließt sie die Seite, endet das Spiel für alle.
- Der Kontakt zwischen den Geräten läuft über die öffentlichen Server von PeerJS und Google. Danach verbinden sich die Geräte möglichst direkt.
- In manchen Netzen (Firmen, Schulen, Mobilfunk) kann die Verbindung blockiert sein.

## Dateien
`sim.js` Spielregeln und Arenen, `view3d.js` 3D-Ansicht, `art.js` flache Ansicht und Muster, `audio.js` Musik und Geräusche, `net.js` Verbindung, `main.js` Oberfläche.

PeerJS und Three.js stehen unter MIT-Lizenz, die Schrift Grandstander unter der SIL Open Font License.
