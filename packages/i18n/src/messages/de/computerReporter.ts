import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Dieser Computer",
  "computerReporter.loadFailed": "Die Einstellungen dieses Computers konnten nicht geladen werden.",
  "computerReporter.changeFailed": "Die Änderung wurde nicht gespeichert.",
  "computerReporter.server.title": "Den Zustand dieses Computers senden an",
  "computerReporter.server.description":
    "Agenten dort sehen ihn nur, wenn du ihnen Zugriff gibst. Das geht, solange OpenBot läuft. Damit es auch bei geschlossenem Fenster weiterläuft, schalte in den Einstellungen „OpenBot im Hintergrund weiter ausführen“ ein.",
  "computerReporter.server.off": "Nirgendwohin",
  "computerReporter.value.presence": "In Benutzung, unbenutzt, gesperrt oder im Ruhezustand",
  "computerReporter.value.battery": "Akku",
  "computerReporter.value.app": "App im Vordergrund und Vollbild",
  "computerReporter.value.title": "Fenstertitel",
  "computerReporter.value.titleDetail":
    "Er kann Privates zeigen, zum Beispiel den Betreff einer E-Mail oder die Seite, die in Chrome offen ist.",
  "computerReporter.value.tabs": "Offene Tabs im OpenBot-Browser",
  "computerReporter.value.call": "Mikrofon oder Kamera in Benutzung",
  "computerReporter.actions.title": "Was Agenten hier dürfen",
  "computerReporter.actions.off": "Nichts",
  "computerReporter.actions.folders": "Ausgewählte Ordner und Links",
  "computerReporter.actions.everything": "Alles",
  "computerReporter.actions.offDetail": "Agenten bekommen keinen zusätzlichen Weg, diesen Computer zu benutzen.",
  "computerReporter.actions.foldersDetail":
    "Agenten mit Zugriff können in den Ordnern unten Dokumente suchen, lesen und öffnen. Sie können auch Links öffnen. Das gilt auch in einer Routine.",
  "computerReporter.actions.everythingDetail":
    "Agenten mit Zugriff können Befehle ausführen, Dateien ändern und Apps benutzen, auch in einer Routine. Eine E-Mail mit einer versteckten Anweisung könnte einen Agenten dazu bringen, etwas auf diesem Computer zu tun.",
  "computerReporter.folders.title": "Ausgewählte Ordner",
  "computerReporter.folders.none": "Kein Ordner ausgewählt",
  "computerReporter.folders.add": "Ordner hinzufügen",
  "computerReporter.folders.remove": "{folder} entfernen",
} as const satisfies PartialTranslation<typeof source>;
