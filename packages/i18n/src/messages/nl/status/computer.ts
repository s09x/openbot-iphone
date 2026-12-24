import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Zien wat je computer doet",
  "status.computer.access": "Je computer gebruiken",
  "status.computer.search": "Bestanden zoeken op {computer}",
  "status.computer.folders": "Zien welke mappen op {computer} de agent mag gebruiken",
  "status.computer.list": "De inhoud van een map op {computer} bekijken",
  "status.computer.read": "Een bestand lezen op {computer}",
  "status.computer.open": "Iets openen op {computer}",
  "status.computer.run": "Een opdracht uitvoeren op {computer}",
  "status.computer.write": "Een bestand schrijven op {computer}",
  "status.computer.screenshot": "Een schermafbeelding maken van {computer}",
  "status.computer.rename": "De naam van {computer} wijzigen",
  "status.computer.use": "De apps op {computer} gebruiken",
  "status.computer.detail.path": "Bestand of map",
  "status.computer.detail.words": "Woorden",
  "status.computer.detail.target": "Opent",
  "status.computer.detail.command": "Opdracht",
  "status.computer.detail.folder": "Map",
  "status.computer.detail.text": "Tekst",
  "status.computer.detail.name": "Nieuwe naam",
} as const satisfies PartialTranslation<typeof source>;
