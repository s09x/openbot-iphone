import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "查看你的电脑正在做什么",
  "status.computer.access": "使用你的电脑",
  "status.computer.search": "在 {computer} 上搜索文件",
  "status.computer.folders": "查看它可以使用 {computer} 上的哪些文件夹",
  "status.computer.list": "列出 {computer} 上某个文件夹的内容",
  "status.computer.read": "读取 {computer} 上的文件",
  "status.computer.open": "在 {computer} 上打开内容",
  "status.computer.run": "在 {computer} 上执行命令",
  "status.computer.write": "在 {computer} 上写入文件",
  "status.computer.screenshot": "截取 {computer} 的屏幕",
  "status.computer.rename": "重命名 {computer}",
  "status.computer.use": "使用 {computer} 上的应用",
  "status.computer.detail.path": "文件或文件夹",
  "status.computer.detail.words": "搜索词",
  "status.computer.detail.target": "打开的内容",
  "status.computer.detail.command": "命令",
  "status.computer.detail.folder": "文件夹",
  "status.computer.detail.text": "文本",
  "status.computer.detail.name": "新名称",
} as const satisfies PartialTranslation<typeof source>;
