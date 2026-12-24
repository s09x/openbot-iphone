import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "現在、このサーバーでは日常生活を利用できません。",
  "error.daily.updateServer": "日常生活を使うには、サーバーを更新してください。",
  "error.daily.address": "https:// で始まり、パスを含まないアドレスを入力してください。",
  "error.daily.entryGone": "この項目はもう存在しません。",
  "error.daily.noPhone": "このサーバーに接続されている iPhone はありません。",
  "error.daily.barkServer": "Bark サーバーのアドレスを入力してください。https:// で始まります。",
  "error.daily.barkDeviceKey": "Bark アプリに表示されるデバイスキーを入力してください。",
  "error.daily.barkUnreachable": "Bark サーバーに接続できません。アドレスを確認してください。",
  "error.daily.barkRefused": "Bark サーバーがメッセージを受け付けませんでした。デバイスキーを確認してください。",
  "error.daily.resultUnreadable": "サーバーは iPhone からの応答を読み取れませんでした。",
  "error.daily.invalid": "この日常生活のリクエストは無効です。",
  "error.daily.tooManyExceptions":
    "1 つのエージェントに設定できる例外は最大 {limit} 件です。先に 1 件削除してください。",
  "error.daily.onPhone": "iPhone だけではこのイベントまたは条件を確認できません。",
} as const satisfies PartialTranslation<typeof source>;
