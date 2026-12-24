import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Deze computer",
  "computerReporter.loadFailed": "De instellingen van deze computer zijn niet geladen.",
  "computerReporter.changeFailed": "De wijziging is niet opgeslagen.",
  "computerReporter.server.title": "Stuur de status van deze computer naar",
  "computerReporter.server.description":
    "Agents daar zien het alleen als je ze toegang geeft. Het werkt zolang OpenBot draait. Wil je dat het doorgaat als het venster dicht is? Zet dan “Laat OpenBot op de achtergrond draaien” aan in Instellingen.",
  "computerReporter.server.off": "Nergens",
  "computerReporter.value.presence": "In gebruik, inactief, vergrendeld of in slaapstand",
  "computerReporter.value.battery": "Batterij",
  "computerReporter.value.app": "App op de voorgrond en volledig scherm",
  "computerReporter.value.title": "Venstertitel",
  "computerReporter.value.titleDetail":
    "Hierin kan privétekst staan, zoals het onderwerp van een e-mail of de pagina die open is in Chrome.",
  "computerReporter.value.tabs": "Open tabbladen van de OpenBot-browser",
  "computerReporter.value.call": "Microfoon of camera in gebruik",
  "computerReporter.actions.title": "Wat agents hier mogen doen",
  "computerReporter.actions.off": "Niets",
  "computerReporter.actions.folders": "Gekozen mappen en links",
  "computerReporter.actions.everything": "Alles",
  "computerReporter.actions.offDetail": "Agents krijgen geen extra manier om deze computer te gebruiken.",
  "computerReporter.actions.foldersDetail":
    "Agents met toegang kunnen documenten in de mappen hieronder zoeken, lezen en openen, en links openen, ook in een routine.",
  "computerReporter.actions.everythingDetail":
    "Agents met toegang kunnen opdrachten uitvoeren, bestanden wijzigen en apps gebruiken, ook in een routine. Een e-mail met een verborgen instructie kan een agent iets op deze computer laten doen.",
  "computerReporter.folders.title": "Gekozen mappen",
  "computerReporter.folders.none": "Geen map gekozen",
  "computerReporter.folders.add": "Map toevoegen",
  "computerReporter.folders.remove": "{folder} verwijderen",
} as const satisfies PartialTranslation<typeof source>;
