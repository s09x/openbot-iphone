import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Día a día no está disponible en este servidor en este momento.",
  "error.daily.updateServer": "Actualiza el servidor para usar Día a día.",
  "error.daily.address": "Introduce una dirección que empiece por https:// y no tenga ruta.",
  "error.daily.entryGone": "Esta entrada ya no existe.",
  "error.daily.noPhone": "No hay ningún iPhone conectado a este servidor.",
  "error.daily.barkServer": "Introduce la dirección de tu servidor Bark. Empieza por https://.",
  "error.daily.barkDeviceKey": "Introduce la clave del dispositivo que muestra la app Bark.",
  "error.daily.barkUnreachable": "No se puede acceder al servidor Bark. Comprueba su dirección.",
  "error.daily.barkRefused": "El servidor Bark no aceptó el mensaje. Comprueba la clave del dispositivo.",
  "error.daily.resultUnreadable": "El servidor no pudo leer la respuesta del iPhone.",
  "error.daily.invalid": "Esta solicitud de Día a día no es válida.",
  "error.daily.tooManyExceptions": "Un agente puede tener como máximo {limit} excepciones. Quita una primero.",
  "error.daily.onPhone": "El iPhone no puede comprobar este evento o esta condición por sí solo.",
} as const satisfies PartialTranslation<typeof source>;
