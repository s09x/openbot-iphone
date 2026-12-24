import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Vita quotidiana al momento non è disponibile su questo server.",
  "error.daily.updateServer": "Aggiorna il server per usare Vita quotidiana.",
  "error.daily.address": "Inserisci un indirizzo che inizia con https:// e non ha un percorso.",
  "error.daily.entryGone": "Questa voce non esiste più.",
  "error.daily.noPhone": "Nessun iPhone è collegato a questo server.",
  "error.daily.barkServer": "Inserisci l’indirizzo del tuo server Bark. Inizia con https://.",
  "error.daily.barkDeviceKey": "Inserisci la chiave del dispositivo mostrata dall’app Bark.",
  "error.daily.barkUnreachable": "Il server Bark non è raggiungibile. Controlla l’indirizzo.",
  "error.daily.barkRefused": "Il server Bark non ha accettato il messaggio. Controlla la chiave del dispositivo.",
  "error.daily.resultUnreadable": "Il server non è riuscito a leggere la risposta dell’iPhone.",
  "error.daily.invalid": "Questa richiesta di Vita quotidiana non è valida.",
  "error.daily.tooManyExceptions": "Un agente può avere al massimo {limit} eccezioni. Rimuovine prima una.",
  "error.daily.onPhone": "L’iPhone non può controllare da solo questo evento o questa condizione.",
} as const satisfies PartialTranslation<typeof source>;
