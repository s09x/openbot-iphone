import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Quotidien n’est pas disponible sur ce serveur pour le moment.",
  "error.daily.updateServer": "Mettez le serveur à jour pour utiliser Quotidien.",
  "error.daily.address": "Saisissez une adresse qui commence par https:// et n’a pas de chemin.",
  "error.daily.entryGone": "Cette entrée n’existe plus.",
  "error.daily.noPhone": "Aucun iPhone n’est connecté à ce serveur.",
  "error.daily.barkServer": "Saisissez l’adresse de votre serveur Bark. Elle commence par https://.",
  "error.daily.barkDeviceKey": "Saisissez la clé de l’appareil affichée par l’app Bark.",
  "error.daily.barkUnreachable": "Le serveur Bark est injoignable. Vérifiez son adresse.",
  "error.daily.barkRefused": "Le serveur Bark n’a pas accepté le message. Vérifiez la clé de l’appareil.",
  "error.daily.resultUnreadable": "Le serveur n’a pas pu lire la réponse de l’iPhone.",
  "error.daily.invalid": "Cette demande de Quotidien n’est pas valide.",
  "error.daily.tooManyExceptions": "Un agent peut avoir au plus {limit} exceptions. Retirez-en une d’abord.",
  "error.daily.onPhone": "L’iPhone ne peut pas vérifier seul cet événement ou cette condition.",
} as const satisfies PartialTranslation<typeof source>;
