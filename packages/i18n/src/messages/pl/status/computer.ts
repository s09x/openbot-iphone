import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Sprawdź, co robi twój komputer",
  "status.computer.access": "Użyj twojego komputera",
  "status.computer.search": "Szukaj plików na {computer}",
  "status.computer.folders": "Sprawdź, których folderów na {computer} może używać agent",
  "status.computer.list": "Wyświetl zawartość folderu na {computer}",
  "status.computer.read": "Odczytaj plik na {computer}",
  "status.computer.open": "Otwórz coś na {computer}",
  "status.computer.run": "Uruchom polecenie na {computer}",
  "status.computer.write": "Zapisz plik na {computer}",
  "status.computer.screenshot": "Zrób zrzut ekranu {computer}",
  "status.computer.rename": "Zmień nazwę {computer}",
  "status.computer.use": "Używaj aplikacji na {computer}",
  "status.computer.detail.path": "Plik lub folder",
  "status.computer.detail.words": "Słowa",
  "status.computer.detail.target": "Otwiera",
  "status.computer.detail.command": "Polecenie",
  "status.computer.detail.folder": "Folder",
  "status.computer.detail.text": "Tekst",
  "status.computer.detail.name": "Nowa nazwa",
} as const satisfies PartialTranslation<typeof source>;
