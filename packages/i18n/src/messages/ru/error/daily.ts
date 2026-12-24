import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Раздел «Повседневная жизнь» сейчас недоступен на этом сервере.",
  "error.daily.updateServer": "Обновите сервер, чтобы пользоваться разделом «Повседневная жизнь».",
  "error.daily.address": "Введите адрес, который начинается с https:// и не содержит пути.",
  "error.daily.entryGone": "Этой записи больше нет.",
  "error.daily.noPhone": "К этому серверу не подключён iPhone.",
  "error.daily.barkServer": "Введите адрес вашего сервера Bark. Он начинается с https://.",
  "error.daily.barkDeviceKey": "Введите ключ устройства, который показывает приложение Bark.",
  "error.daily.barkUnreachable": "Сервер Bark недоступен. Проверьте его адрес.",
  "error.daily.barkRefused": "Сервер Bark не принял сообщение. Проверьте ключ устройства.",
  "error.daily.resultUnreadable": "Сервер не смог прочитать ответ iPhone.",
  "error.daily.invalid": "Этот запрос раздела «Повседневная жизнь» недействителен.",
  "error.daily.tooManyExceptions": "Максимальное число исключений у агента: {limit}. Сначала удалите одно.",
  "error.daily.onPhone": "iPhone не может сам проверить это событие или условие.",
} as const satisfies PartialTranslation<typeof source>;
