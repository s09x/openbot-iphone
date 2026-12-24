import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Codzienne życie jest teraz niedostępne na tym serwerze.",
  "error.daily.updateServer": "Zaktualizuj serwer, aby używać Codziennego życia.",
  "error.daily.address": "Wpisz adres, który zaczyna się od https:// i nie ma ścieżki.",
  "error.daily.entryGone": "Ten wpis już nie istnieje.",
  "error.daily.noPhone": "Żaden iPhone nie jest połączony z tym serwerem.",
  "error.daily.barkServer": "Wpisz adres swojego serwera Bark. Zaczyna się od https://.",
  "error.daily.barkDeviceKey": "Wpisz klucz urządzenia, który pokazuje aplikacja Bark.",
  "error.daily.barkUnreachable": "Nie można połączyć się z serwerem Bark. Sprawdź jego adres.",
  "error.daily.barkRefused": "Serwer Bark nie przyjął wiadomości. Sprawdź klucz urządzenia.",
  "error.daily.resultUnreadable": "Serwer nie mógł odczytać odpowiedzi iPhone’a.",
  "error.daily.invalid": "To żądanie dotyczące Codziennego życia jest nieprawidłowe.",
  "error.daily.tooManyExceptions": "Maksymalna liczba wyjątków agenta: {limit}. Najpierw usuń jeden z nich.",
  "error.daily.onPhone": "iPhone nie może samodzielnie sprawdzić tego zdarzenia lub warunku.",
} as const satisfies PartialTranslation<typeof source>;
