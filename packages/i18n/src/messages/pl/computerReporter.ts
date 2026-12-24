import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Ten komputer",
  "computerReporter.loadFailed": "Nie wczytano ustawień tego komputera.",
  "computerReporter.changeFailed": "Zmiana nie została zapisana.",
  "computerReporter.server.title": "Wysyłaj stan tego komputera do",
  "computerReporter.server.description":
    "Agenci na tym serwerze widzą go tylko wtedy, gdy dasz im dostęp. Działa to, dopóki działa OpenBot. Aby działało też przy zamkniętym oknie, włącz „Utrzymuj OpenBot w tle” w Ustawieniach.",
  "computerReporter.server.off": "Nigdzie",
  "computerReporter.value.presence": "W użyciu, bezczynny, zablokowany lub uśpiony",
  "computerReporter.value.battery": "Bateria",
  "computerReporter.value.app": "Aplikacja na wierzchu i pełny ekran",
  "computerReporter.value.title": "Tytuł okna",
  "computerReporter.value.titleDetail":
    "Może zawierać prywatny tekst, na przykład temat e-maila lub stronę otwartą w Chrome.",
  "computerReporter.value.tabs": "Otwarte karty przeglądarki OpenBot",
  "computerReporter.value.call": "Mikrofon lub kamera w użyciu",
  "computerReporter.actions.title": "Co agenci mogą tu robić",
  "computerReporter.actions.off": "Nic",
  "computerReporter.actions.folders": "Wybrane foldery i linki",
  "computerReporter.actions.everything": "Wszystko",
  "computerReporter.actions.offDetail": "Agenci nie dostają dodatkowego sposobu korzystania z tego komputera.",
  "computerReporter.actions.foldersDetail":
    "Agenci z dostępem mogą wyszukiwać, czytać i otwierać dokumenty w poniższych folderach oraz otwierać linki, także w rutynie.",
  "computerReporter.actions.everythingDetail":
    "Agenci z dostępem mogą uruchamiać polecenia, zmieniać pliki i używać aplikacji, także w rutynie. E-mail z ukrytą instrukcją może skłonić agenta do zrobienia czegoś na tym komputerze.",
  "computerReporter.folders.title": "Wybrane foldery",
  "computerReporter.folders.none": "Nie wybrano folderu",
  "computerReporter.folders.add": "Dodaj folder",
  "computerReporter.folders.remove": "Usuń {folder}",
} as const satisfies PartialTranslation<typeof source>;
