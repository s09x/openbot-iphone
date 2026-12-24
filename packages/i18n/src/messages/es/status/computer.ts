import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Ver qué está haciendo tu equipo",
  "status.computer.access": "Usar tu equipo",
  "status.computer.search": "Buscar archivos en {computer}",
  "status.computer.folders": "Ver qué carpetas de {computer} puede usar",
  "status.computer.list": "Ver el contenido de una carpeta en {computer}",
  "status.computer.read": "Leer un archivo en {computer}",
  "status.computer.open": "Abrir algo en {computer}",
  "status.computer.run": "Ejecutar un comando en {computer}",
  "status.computer.write": "Escribir un archivo en {computer}",
  "status.computer.screenshot": "Hacer una captura de pantalla de {computer}",
  "status.computer.rename": "Cambiar el nombre de {computer}",
  "status.computer.use": "Usar las apps de {computer}",
  "status.computer.detail.path": "Archivo o carpeta",
  "status.computer.detail.words": "Palabras",
  "status.computer.detail.target": "Abre",
  "status.computer.detail.command": "Comando",
  "status.computer.detail.folder": "Carpeta",
  "status.computer.detail.text": "Texto",
  "status.computer.detail.name": "Nuevo nombre",
} as const satisfies PartialTranslation<typeof source>;
