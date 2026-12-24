import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "このコンピューター",
  "computerReporter.loadFailed": "このコンピューターの設定を読み込めませんでした。",
  "computerReporter.changeFailed": "変更を保存できませんでした。",
  "computerReporter.server.title": "このコンピューターの状態の送信先",
  "computerReporter.server.description":
    "送信先のエージェントは、アクセスを許可した場合にだけ状態を見られます。OpenBot の実行中に動作します。ウィンドウを閉じても動作させるには、設定で「OpenBot をバックグラウンドで実行し続ける」をオンにしてください。",
  "computerReporter.server.off": "送信しない",
  "computerReporter.value.presence": "使用中、未使用、ロック中、スリープ中",
  "computerReporter.value.battery": "バッテリー",
  "computerReporter.value.app": "最前面のアプリと全画面表示",
  "computerReporter.value.title": "ウィンドウのタイトル",
  "computerReporter.value.titleDetail":
    "メールの件名や Chrome で開いているページなど、個人的な内容が見えることがあります。",
  "computerReporter.value.tabs": "OpenBot ブラウザーで開いているタブ",
  "computerReporter.value.call": "マイクまたはカメラの使用",
  "computerReporter.actions.title": "エージェントがここでできること",
  "computerReporter.actions.off": "なし",
  "computerReporter.actions.folders": "選んだフォルダーとリンク",
  "computerReporter.actions.everything": "すべて",
  "computerReporter.actions.offDetail": "エージェントがこのコンピューターを使う手段は追加されません。",
  "computerReporter.actions.foldersDetail":
    "アクセスを許可したエージェントは、以下のフォルダー内の書類を探して読み、開くことができます。リンクも開けます。ルーティンでも同じです。",
  "computerReporter.actions.everythingDetail":
    "アクセスを許可したエージェントは、コマンドの実行、ファイルの変更、アプリの操作ができます。ルーティンでも同じです。隠れた指示を含むメールによって、エージェントがこのコンピューターで何かをしてしまう可能性があります。",
  "computerReporter.folders.title": "選んだフォルダー",
  "computerReporter.folders.none": "フォルダーが選ばれていません",
  "computerReporter.folders.add": "フォルダーを追加",
  "computerReporter.folders.remove": "{folder} を削除",
} as const satisfies PartialTranslation<typeof source>;
