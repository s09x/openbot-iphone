import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Посмотреть, что делает ваш компьютер",
  "status.computer.access": "Использовать ваш компьютер",
  "status.computer.search": "Искать файлы на {computer}",
  "status.computer.folders": "Посмотреть, какими папками на {computer} может пользоваться агент",
  "status.computer.list": "Показать содержимое папки на {computer}",
  "status.computer.read": "Прочитать файл на {computer}",
  "status.computer.open": "Открыть что-то на {computer}",
  "status.computer.run": "Выполнить команду на {computer}",
  "status.computer.write": "Записать файл на {computer}",
  "status.computer.screenshot": "Сделать снимок экрана {computer}",
  "status.computer.rename": "Переименовать {computer}",
  "status.computer.use": "Использовать приложения на {computer}",
  "status.computer.detail.path": "Файл или папка",
  "status.computer.detail.words": "Слова",
  "status.computer.detail.target": "Откроет",
  "status.computer.detail.command": "Команда",
  "status.computer.detail.folder": "Папка",
  "status.computer.detail.text": "Текст",
  "status.computer.detail.name": "Новое имя",
} as const satisfies PartialTranslation<typeof source>;
