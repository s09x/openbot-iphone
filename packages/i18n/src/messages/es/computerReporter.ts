import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Este equipo",
  "computerReporter.loadFailed": "No se pudieron cargar los ajustes de este equipo.",
  "computerReporter.changeFailed": "El cambio no se guardó.",
  "computerReporter.server.title": "Enviar el estado de este equipo a",
  "computerReporter.server.description":
    "Los agentes de ese servidor solo lo ven si les das acceso. Funciona mientras OpenBot está en marcha. Para que siga con la ventana cerrada, activa «Mantener OpenBot en segundo plano» en Ajustes.",
  "computerReporter.server.off": "A ningún sitio",
  "computerReporter.value.presence": "En uso, sin usar, bloqueado o en reposo",
  "computerReporter.value.battery": "Batería",
  "computerReporter.value.app": "App en primer plano y pantalla completa",
  "computerReporter.value.title": "Título de la ventana",
  "computerReporter.value.titleDetail":
    "Puede mostrar texto privado, como el asunto de un correo o la página abierta en Chrome.",
  "computerReporter.value.tabs": "Pestañas abiertas del navegador de OpenBot",
  "computerReporter.value.call": "Micrófono o cámara en uso",
  "computerReporter.actions.title": "Qué pueden hacer aquí los agentes",
  "computerReporter.actions.off": "Nada",
  "computerReporter.actions.folders": "Carpetas elegidas y enlaces",
  "computerReporter.actions.everything": "Todo",
  "computerReporter.actions.offDetail": "Los agentes no obtienen ninguna forma adicional de usar este equipo.",
  "computerReporter.actions.foldersDetail":
    "Los agentes con acceso pueden buscar, leer y abrir documentos en las carpetas de abajo, y abrir enlaces, también en una rutina.",
  "computerReporter.actions.everythingDetail":
    "Los agentes con acceso pueden ejecutar comandos, cambiar archivos y usar apps, también en una rutina. Un correo con una instrucción oculta podría hacer que un agente haga algo en este equipo.",
  "computerReporter.folders.title": "Carpetas elegidas",
  "computerReporter.folders.none": "Ninguna carpeta elegida",
  "computerReporter.folders.add": "Añadir carpeta",
  "computerReporter.folders.remove": "Quitar {folder}",
} as const satisfies PartialTranslation<typeof source>;
