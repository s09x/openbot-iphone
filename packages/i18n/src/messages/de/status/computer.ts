import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Sehen, was auf deinem Computer gerade passiert",
  "status.computer.access": "Deinen Computer benutzen",
  "status.computer.search": "Dateien auf {computer} suchen",
  "status.computer.folders": "Sehen, welche Ordner auf {computer} erlaubt sind",
  "status.computer.list": "Einen Ordner auf {computer} auflisten",
  "status.computer.read": "Eine Datei auf {computer} lesen",
  "status.computer.open": "Etwas auf {computer} öffnen",
  "status.computer.run": "Einen Befehl auf {computer} ausführen",
  "status.computer.write": "Eine Datei auf {computer} schreiben",
  "status.computer.screenshot": "Einen Screenshot von {computer} machen",
  "status.computer.rename": "{computer} umbenennen",
  "status.computer.use": "Die Apps auf {computer} benutzen",
  "status.computer.detail.path": "Datei oder Ordner",
  "status.computer.detail.words": "Wörter",
  "status.computer.detail.target": "Öffnet",
  "status.computer.detail.command": "Befehl",
  "status.computer.detail.folder": "Ordner",
  "status.computer.detail.text": "Text",
  "status.computer.detail.name": "Neuer Name",
} as const satisfies PartialTranslation<typeof source>;
