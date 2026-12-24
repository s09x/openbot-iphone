import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Dagelijks leven is nu niet beschikbaar op deze server.",
  "error.daily.updateServer": "Werk de server bij om Dagelijks leven te gebruiken.",
  "error.daily.address": "Voer een adres in dat met https:// begint en geen pad heeft.",
  "error.daily.entryGone": "Dit item bestaat niet meer.",
  "error.daily.noPhone": "Er is geen iPhone gekoppeld aan deze server.",
  "error.daily.barkServer": "Voer het adres van je Bark-server in. Het begint met https://.",
  "error.daily.barkDeviceKey": "Voer de apparaatsleutel in die de Bark-app toont.",
  "error.daily.barkUnreachable": "De Bark-server is niet bereikbaar. Controleer het adres.",
  "error.daily.barkRefused": "De Bark-server heeft het bericht niet geaccepteerd. Controleer de apparaatsleutel.",
  "error.daily.resultUnreadable": "De server kon het antwoord van de iPhone niet lezen.",
  "error.daily.invalid": "Dit verzoek voor Dagelijks leven is niet geldig.",
  "error.daily.tooManyExceptions": "Een agent kan maximaal {limit} uitzonderingen hebben. Verwijder er eerst een.",
  "error.daily.onPhone": "De iPhone kan deze gebeurtenis of voorwaarde niet zelf controleren.",
} as const satisfies PartialTranslation<typeof source>;
