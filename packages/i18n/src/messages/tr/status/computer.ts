import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Bilgisayarınızın ne yaptığını gör",
  "status.computer.access": "Bilgisayarınızı kullan",
  "status.computer.search": "{computer} bilgisayarında dosya ara",
  "status.computer.folders": "{computer} bilgisayarında hangi klasörleri kullanabileceğini gör",
  "status.computer.list": "{computer} bilgisayarındaki bir klasörü listele",
  "status.computer.read": "{computer} bilgisayarında bir dosyayı oku",
  "status.computer.open": "{computer} bilgisayarında bir şey aç",
  "status.computer.run": "{computer} bilgisayarında bir komut çalıştır",
  "status.computer.write": "{computer} bilgisayarında bir dosyaya yaz",
  "status.computer.screenshot": "{computer} bilgisayarının ekran görüntüsünü al",
  "status.computer.rename": "{computer} bilgisayarını yeniden adlandır",
  "status.computer.use": "{computer} bilgisayarındaki uygulamaları kullan",
  "status.computer.detail.path": "Dosya veya klasör",
  "status.computer.detail.words": "Sözcükler",
  "status.computer.detail.target": "Açılacak öğe",
  "status.computer.detail.command": "Komut",
  "status.computer.detail.folder": "Klasör",
  "status.computer.detail.text": "Metin",
  "status.computer.detail.name": "Yeni ad",
} as const satisfies PartialTranslation<typeof source>;
