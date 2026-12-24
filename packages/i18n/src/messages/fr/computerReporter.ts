import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Cet ordinateur",
  "computerReporter.loadFailed": "Impossible de charger les réglages de cet ordinateur.",
  "computerReporter.changeFailed": "La modification n’a pas été enregistrée.",
  "computerReporter.server.title": "Envoyer l’état de cet ordinateur à",
  "computerReporter.server.description":
    "Les agents de ce serveur ne le voient que si vous leur donnez accès. Cela fonctionne tant qu’OpenBot est en marche. Pour continuer avec la fenêtre fermée, activez « Garder OpenBot actif en arrière-plan » dans Réglages.",
  "computerReporter.server.off": "Nulle part",
  "computerReporter.value.presence": "Utilisé, inutilisé, verrouillé ou en veille",
  "computerReporter.value.battery": "Batterie",
  "computerReporter.value.app": "App au premier plan et plein écran",
  "computerReporter.value.title": "Titre de la fenêtre",
  "computerReporter.value.titleDetail":
    "Il peut montrer du texte privé, comme l’objet d’un e-mail ou la page ouverte dans Chrome.",
  "computerReporter.value.tabs": "Onglets ouverts du navigateur OpenBot",
  "computerReporter.value.call": "Micro ou caméra en cours d’utilisation",
  "computerReporter.actions.title": "Ce que les agents peuvent faire ici",
  "computerReporter.actions.off": "Rien",
  "computerReporter.actions.folders": "Dossiers choisis et liens",
  "computerReporter.actions.everything": "Tout",
  "computerReporter.actions.offDetail": "Les agents n’ont pas de moyen supplémentaire d’utiliser cet ordinateur.",
  "computerReporter.actions.foldersDetail":
    "Les agents qui ont accès peuvent chercher, lire et ouvrir des documents dans les dossiers ci-dessous, et ouvrir des liens, aussi dans une routine.",
  "computerReporter.actions.everythingDetail":
    "Les agents qui ont accès peuvent exécuter des commandes, modifier des fichiers et utiliser des apps, aussi dans une routine. Un e-mail contenant une instruction cachée pourrait pousser un agent à faire quelque chose sur cet ordinateur.",
  "computerReporter.folders.title": "Dossiers choisis",
  "computerReporter.folders.none": "Aucun dossier choisi",
  "computerReporter.folders.add": "Ajouter un dossier",
  "computerReporter.folders.remove": "Retirer {folder}",
} as const satisfies PartialTranslation<typeof source>;
