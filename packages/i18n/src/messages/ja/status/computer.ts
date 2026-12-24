import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "コンピューターの使用状況を見る",
  "status.computer.access": "コンピューターを使う",
  "status.computer.search": "{computer} でファイルを検索",
  "status.computer.folders": "{computer} で使えるフォルダーを確認",
  "status.computer.list": "{computer} のフォルダーの内容を一覧表示",
  "status.computer.read": "{computer} のファイルを読み取る",
  "status.computer.open": "{computer} でファイルやリンクを開く",
  "status.computer.run": "{computer} でコマンドを実行",
  "status.computer.write": "{computer} のファイルに書き込む",
  "status.computer.screenshot": "{computer} のスクリーンショットを撮る",
  "status.computer.rename": "{computer} の名前を変更",
  "status.computer.use": "{computer} のアプリを使う",
  "status.computer.detail.path": "ファイルまたはフォルダー",
  "status.computer.detail.words": "検索語句",
  "status.computer.detail.target": "開く対象",
  "status.computer.detail.command": "コマンド",
  "status.computer.detail.folder": "フォルダー",
  "status.computer.detail.text": "テキスト",
  "status.computer.detail.name": "新しい名前",
} as const satisfies PartialTranslation<typeof source>;
