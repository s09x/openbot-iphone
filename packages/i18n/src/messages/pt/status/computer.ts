import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Ver o que seu computador está fazendo",
  "status.computer.access": "Usar seu computador",
  "status.computer.search": "Pesquisar arquivos em {computer}",
  "status.computer.folders": "Ver quais pastas em {computer} o agente pode usar",
  "status.computer.list": "Listar uma pasta em {computer}",
  "status.computer.read": "Ler um arquivo em {computer}",
  "status.computer.open": "Abrir algo em {computer}",
  "status.computer.run": "Executar um comando em {computer}",
  "status.computer.write": "Gravar um arquivo em {computer}",
  "status.computer.screenshot": "Fazer uma captura de tela de {computer}",
  "status.computer.rename": "Renomear {computer}",
  "status.computer.use": "Usar os apps em {computer}",
  "status.computer.detail.path": "Arquivo ou pasta",
  "status.computer.detail.words": "Palavras",
  "status.computer.detail.target": "Abre",
  "status.computer.detail.command": "Comando",
  "status.computer.detail.folder": "Pasta",
  "status.computer.detail.text": "Texto",
  "status.computer.detail.name": "Novo nome",
} as const satisfies PartialTranslation<typeof source>;
