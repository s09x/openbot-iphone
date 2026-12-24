import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "这台电脑",
  "computerReporter.loadFailed": "无法加载这台电脑的设置。",
  "computerReporter.changeFailed": "无法保存更改。",
  "computerReporter.server.title": "将这台电脑的状态发送到",
  "computerReporter.server.description":
    "那里的助手只有在你授予访问权限后才能看到。此功能在 OpenBot 运行时生效。如需在关闭窗口后继续，请在设置中开启“让 OpenBot 在后台保持运行”。",
  "computerReporter.server.off": "不发送",
  "computerReporter.value.presence": "使用中、未使用、已锁定或睡眠",
  "computerReporter.value.battery": "电池",
  "computerReporter.value.app": "最前面的应用和全屏状态",
  "computerReporter.value.title": "窗口标题",
  "computerReporter.value.titleDetail": "其中可能包含私人内容，例如邮件主题或 Chrome 中打开的网页。",
  "computerReporter.value.tabs": "OpenBot 浏览器中打开的标签页",
  "computerReporter.value.call": "麦克风或摄像头是否在使用",
  "computerReporter.actions.title": "助手可以在这里做什么",
  "computerReporter.actions.off": "无",
  "computerReporter.actions.folders": "所选文件夹和链接",
  "computerReporter.actions.everything": "全部",
  "computerReporter.actions.offDetail": "助手不会获得使用这台电脑的额外方式。",
  "computerReporter.actions.foldersDetail":
    "有访问权限的助手可以查找、阅读和打开以下文件夹中的文档，也可以打开链接，在自动化任务中同样如此。",
  "computerReporter.actions.everythingDetail":
    "有访问权限的助手可以运行命令、更改文件和使用应用，在自动化任务中同样如此。含有隐藏指令的邮件可能会让助手在这台电脑上执行操作。",
  "computerReporter.folders.title": "所选文件夹",
  "computerReporter.folders.none": "未选择文件夹",
  "computerReporter.folders.add": "添加文件夹",
  "computerReporter.folders.remove": "移除 {folder}",
} as const satisfies PartialTranslation<typeof source>;
