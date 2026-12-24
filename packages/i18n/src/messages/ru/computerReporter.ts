import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Этот компьютер",
  "computerReporter.loadFailed": "Настройки этого компьютера не загрузились.",
  "computerReporter.changeFailed": "Изменение не сохранено.",
  "computerReporter.server.title": "Отправлять состояние этого компьютера на",
  "computerReporter.server.description":
    "Агенты на этом сервере видят его, только если вы дадите им доступ. Это работает, пока запущен OpenBot. Чтобы всё работало и с закрытым окном, включите «Держать OpenBot запущенным в фоне» в настройках.",
  "computerReporter.server.off": "Никуда",
  "computerReporter.value.presence": "Используется, простаивает, заблокирован или спит",
  "computerReporter.value.battery": "Батарея",
  "computerReporter.value.app": "Активное приложение и полноэкранный режим",
  "computerReporter.value.title": "Заголовок окна",
  "computerReporter.value.titleDetail":
    "В нём может быть личный текст, например тема письма или страница, открытая в Chrome.",
  "computerReporter.value.tabs": "Открытые вкладки браузера OpenBot",
  "computerReporter.value.call": "Используется микрофон или камера",
  "computerReporter.actions.title": "Что агентам можно делать здесь",
  "computerReporter.actions.off": "Ничего",
  "computerReporter.actions.folders": "Выбранные папки и ссылки",
  "computerReporter.actions.everything": "Всё",
  "computerReporter.actions.offDetail": "Агенты не получают дополнительных способов использовать этот компьютер.",
  "computerReporter.actions.foldersDetail":
    "Агенты с доступом могут находить, читать и открывать документы в папках ниже, а также открывать ссылки, в том числе в регулярной задаче.",
  "computerReporter.actions.everythingDetail":
    "Агенты с доступом могут выполнять команды, менять файлы и пользоваться приложениями, в том числе в регулярной задаче. Письмо со скрытой инструкцией может заставить агента что-то сделать на этом компьютере.",
  "computerReporter.folders.title": "Выбранные папки",
  "computerReporter.folders.none": "Папка не выбрана",
  "computerReporter.folders.add": "Добавить папку",
  "computerReporter.folders.remove": "Убрать {folder}",
} as const satisfies PartialTranslation<typeof source>;
