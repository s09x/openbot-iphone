import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Este computador",
  "computerReporter.loadFailed": "As configurações deste computador não foram carregadas.",
  "computerReporter.changeFailed": "A alteração não foi salva.",
  "computerReporter.server.title": "Enviar o estado deste computador para",
  "computerReporter.server.description":
    "Os agentes desse servidor só veem isso se você der acesso a eles. Funciona enquanto o OpenBot está aberto. Para continuar com a janela fechada, ative “Deixar o OpenBot rodando em segundo plano” em Configurações.",
  "computerReporter.server.off": "Nenhum servidor",
  "computerReporter.value.presence": "Em uso, inativo, bloqueado ou suspenso",
  "computerReporter.value.battery": "Bateria",
  "computerReporter.value.app": "App em primeiro plano e tela cheia",
  "computerReporter.value.title": "Título da janela",
  "computerReporter.value.titleDetail":
    "Ele pode mostrar texto privado, como o assunto de um e-mail ou a página aberta no Chrome.",
  "computerReporter.value.tabs": "Abas abertas do navegador do OpenBot",
  "computerReporter.value.call": "Microfone ou câmera em uso",
  "computerReporter.actions.title": "O que os agentes podem fazer aqui",
  "computerReporter.actions.off": "Nada",
  "computerReporter.actions.folders": "Pastas escolhidas e links",
  "computerReporter.actions.everything": "Tudo",
  "computerReporter.actions.offDetail": "Os agentes não ganham nenhuma forma extra de usar este computador.",
  "computerReporter.actions.foldersDetail":
    "Os agentes com acesso podem encontrar, ler e abrir documentos nas pastas abaixo e abrir links, também em uma rotina.",
  "computerReporter.actions.everythingDetail":
    "Os agentes com acesso podem executar comandos, alterar arquivos e usar apps, também em uma rotina. Um e-mail com uma instrução oculta pode levar um agente a fazer algo neste computador.",
  "computerReporter.folders.title": "Pastas escolhidas",
  "computerReporter.folders.none": "Nenhuma pasta escolhida",
  "computerReporter.folders.add": "Adicionar pasta",
  "computerReporter.folders.remove": "Remover {folder}",
} as const satisfies PartialTranslation<typeof source>;
