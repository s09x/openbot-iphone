import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Questo computer",
  "computerReporter.loadFailed": "Impossibile caricare le impostazioni di questo computer.",
  "computerReporter.changeFailed": "La modifica non è stata salvata.",
  "computerReporter.server.title": "Invia lo stato di questo computer a",
  "computerReporter.server.description":
    "Gli agenti di quel server lo vedono solo se dai loro l’accesso. Funziona mentre OpenBot è in esecuzione. Per continuare anche a finestra chiusa, attiva «Mantieni OpenBot in esecuzione in background» nelle Impostazioni.",
  "computerReporter.server.off": "Da nessuna parte",
  "computerReporter.value.presence": "In uso, inattivo, bloccato o in sospensione",
  "computerReporter.value.battery": "Batteria",
  "computerReporter.value.app": "App in primo piano e schermo intero",
  "computerReporter.value.title": "Titolo della finestra",
  "computerReporter.value.titleDetail":
    "Può mostrare testo privato, come l’oggetto di un’email o la pagina aperta in Chrome.",
  "computerReporter.value.tabs": "Schede aperte del browser di OpenBot",
  "computerReporter.value.call": "Microfono o fotocamera in uso",
  "computerReporter.actions.title": "Cosa possono fare qui gli agenti",
  "computerReporter.actions.off": "Niente",
  "computerReporter.actions.folders": "Cartelle scelte e link",
  "computerReporter.actions.everything": "Tutto",
  "computerReporter.actions.offDetail": "Gli agenti non hanno altri modi per usare questo computer.",
  "computerReporter.actions.foldersDetail":
    "Gli agenti con accesso possono cercare, leggere e aprire documenti nelle cartelle qui sotto e aprire link, anche in una routine.",
  "computerReporter.actions.everythingDetail":
    "Gli agenti con accesso possono eseguire comandi, modificare file e usare app, anche in una routine. Un’email con un’istruzione nascosta potrebbe spingere un agente a fare qualcosa su questo computer.",
  "computerReporter.folders.title": "Cartelle scelte",
  "computerReporter.folders.none": "Nessuna cartella scelta",
  "computerReporter.folders.add": "Aggiungi cartella",
  "computerReporter.folders.remove": "Rimuovi {folder}",
} as const satisfies PartialTranslation<typeof source>;
