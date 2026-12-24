import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "O Dia a dia não está disponível neste servidor agora.",
  "error.daily.updateServer": "Atualize o servidor para usar o Dia a dia.",
  "error.daily.address": "Digite um endereço que comece com https:// e não tenha caminho.",
  "error.daily.entryGone": "Este item não existe mais.",
  "error.daily.noPhone": "Nenhum iPhone está conectado a este servidor.",
  "error.daily.barkServer": "Digite o endereço do seu servidor Bark. Ele começa com https://.",
  "error.daily.barkDeviceKey": "Digite a chave do dispositivo que o app Bark mostra.",
  "error.daily.barkUnreachable": "Não foi possível acessar o servidor Bark. Verifique o endereço.",
  "error.daily.barkRefused": "O servidor Bark não aceitou a mensagem. Verifique a chave do dispositivo.",
  "error.daily.resultUnreadable": "O servidor não conseguiu ler a resposta do iPhone.",
  "error.daily.invalid": "Esta solicitação do Dia a dia não é válida.",
  "error.daily.tooManyExceptions": "Um agente pode ter no máximo {limit} exceções. Remova uma primeiro.",
  "error.daily.onPhone": "O iPhone não consegue verificar este evento ou condição sozinho.",
} as const satisfies PartialTranslation<typeof source>;
