import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Alltag ist auf diesem Server gerade nicht verfügbar.",
  "error.daily.updateServer": "Aktualisiere den Server, um Alltag zu nutzen.",
  "error.daily.address": "Gib eine Adresse ein, die mit https:// beginnt und keinen Pfad hat.",
  "error.daily.entryGone": "Diesen Eintrag gibt es nicht mehr.",
  "error.daily.noPhone": "Mit diesem Server ist kein iPhone verbunden.",
  "error.daily.barkServer": "Gib die Adresse deines Bark-Servers ein. Sie beginnt mit https://.",
  "error.daily.barkDeviceKey": "Gib den Geräteschlüssel ein, den die Bark-App anzeigt.",
  "error.daily.barkUnreachable": "Der Bark-Server ist nicht erreichbar. Prüfe seine Adresse.",
  "error.daily.barkRefused": "Der Bark-Server hat die Nachricht nicht angenommen. Prüfe den Geräteschlüssel.",
  "error.daily.resultUnreadable": "Der Server konnte die Antwort des iPhones nicht lesen.",
  "error.daily.invalid": "Diese Anfrage für Alltag ist nicht gültig.",
  "error.daily.tooManyExceptions": "Ein Agent kann höchstens {limit} Ausnahmen haben. Entferne zuerst eine.",
  "error.daily.onPhone": "Das iPhone kann dieses Ereignis oder diese Bedingung nicht selbst prüfen.",
} as const satisfies PartialTranslation<typeof source>;
