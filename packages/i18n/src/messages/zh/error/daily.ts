import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "日常生活目前在此服务器上不可用。",
  "error.daily.updateServer": "请更新服务器以使用日常生活。",
  "error.daily.address": "请输入以 https:// 开头且不含路径的地址。",
  "error.daily.entryGone": "此条目已不存在。",
  "error.daily.noPhone": "没有 iPhone 连接到此服务器。",
  "error.daily.barkServer": "请输入你的 Bark 服务器地址，以 https:// 开头。",
  "error.daily.barkDeviceKey": "请输入 Bark 应用显示的设备密钥。",
  "error.daily.barkUnreachable": "无法连接 Bark 服务器。请检查其地址。",
  "error.daily.barkRefused": "Bark 服务器未接受该消息。请检查设备密钥。",
  "error.daily.resultUnreadable": "服务器无法读取 iPhone 的回应。",
  "error.daily.invalid": "此日常生活请求无效。",
  "error.daily.tooManyExceptions": "每个助手最多可以有 {limit} 个例外。请先移除一个。",
  "error.daily.onPhone": "iPhone 无法自行检查此事件或条件。",
} as const satisfies PartialTranslation<typeof source>;
