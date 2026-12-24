import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Vedere cosa sta facendo il tuo computer",
  "status.computer.access": "Usare il tuo computer",
  "status.computer.search": "Cercare file su {computer}",
  "status.computer.folders": "Vedere quali cartelle di {computer} può usare",
  "status.computer.list": "Elencare una cartella su {computer}",
  "status.computer.read": "Leggere un file su {computer}",
  "status.computer.open": "Aprire qualcosa su {computer}",
  "status.computer.run": "Eseguire un comando su {computer}",
  "status.computer.write": "Scrivere un file su {computer}",
  "status.computer.screenshot": "Acquisire uno screenshot di {computer}",
  "status.computer.rename": "Rinominare {computer}",
  "status.computer.use": "Usare le app su {computer}",
  "status.computer.detail.path": "File o cartella",
  "status.computer.detail.words": "Parole",
  "status.computer.detail.target": "Apre",
  "status.computer.detail.command": "Comando",
  "status.computer.detail.folder": "Cartella",
  "status.computer.detail.text": "Testo",
  "status.computer.detail.name": "Nuovo nome",
} as const satisfies PartialTranslation<typeof source>;
