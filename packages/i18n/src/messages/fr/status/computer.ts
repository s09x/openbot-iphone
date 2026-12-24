import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Voir ce que fait votre ordinateur",
  "status.computer.access": "Utiliser votre ordinateur",
  "status.computer.search": "Rechercher des fichiers sur {computer}",
  "status.computer.folders": "Voir quels dossiers de {computer} sont autorisés",
  "status.computer.list": "Lister un dossier sur {computer}",
  "status.computer.read": "Lire un fichier sur {computer}",
  "status.computer.open": "Ouvrir quelque chose sur {computer}",
  "status.computer.run": "Exécuter une commande sur {computer}",
  "status.computer.write": "Écrire un fichier sur {computer}",
  "status.computer.screenshot": "Faire une capture d’écran de {computer}",
  "status.computer.rename": "Renommer {computer}",
  "status.computer.use": "Utiliser les apps sur {computer}",
  "status.computer.detail.path": "Fichier ou dossier",
  "status.computer.detail.words": "Mots",
  "status.computer.detail.target": "Ouvre",
  "status.computer.detail.command": "Commande",
  "status.computer.detail.folder": "Dossier",
  "status.computer.detail.text": "Texte",
  "status.computer.detail.name": "Nouveau nom",
} as const satisfies PartialTranslation<typeof source>;
