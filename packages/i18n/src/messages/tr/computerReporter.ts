import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Bu bilgisayar",
  "computerReporter.loadFailed": "Bu bilgisayarın ayarları yüklenemedi.",
  "computerReporter.changeFailed": "Değişiklik kaydedilmedi.",
  "computerReporter.server.title": "Bu bilgisayarın durumunun gönderileceği yer",
  "computerReporter.server.description":
    "Oradaki ajanlar bunu yalnızca erişim verirseniz görür. OpenBot çalıştığı sürece işler. Pencere kapalıyken de sürmesi için Ayarlar'da “OpenBot kapatılınca arka planda çalışmayı sürdürsün” seçeneğini açın.",
  "computerReporter.server.off": "Hiçbir yer",
  "computerReporter.value.presence": "Kullanımda, boşta, kilitli veya uykuda",
  "computerReporter.value.battery": "Pil",
  "computerReporter.value.app": "Öndeki uygulama ve tam ekran",
  "computerReporter.value.title": "Pencere başlığı",
  "computerReporter.value.titleDetail":
    "Bir e-postanın konusu veya Chrome'da açık olan sayfa gibi özel metinler gösterebilir.",
  "computerReporter.value.tabs": "OpenBot tarayıcısının açık sekmeleri",
  "computerReporter.value.call": "Mikrofon veya kamera kullanımda",
  "computerReporter.actions.title": "Ajanların burada yapabilecekleri",
  "computerReporter.actions.off": "Hiçbir şey",
  "computerReporter.actions.folders": "Seçilen klasörler ve bağlantılar",
  "computerReporter.actions.everything": "Her şey",
  "computerReporter.actions.offDetail": "Ajanlar bu bilgisayarı kullanmak için ek bir yol almaz.",
  "computerReporter.actions.foldersDetail":
    "Erişimi olan ajanlar, bir rutin sırasında da aşağıdaki klasörlerde belgeleri bulabilir, okuyabilir ve açabilir, ayrıca bağlantıları açabilir.",
  "computerReporter.actions.everythingDetail":
    "Erişimi olan ajanlar, bir rutin sırasında da komut çalıştırabilir, dosyaları değiştirebilir ve uygulamaları kullanabilir. Gizli bir talimat içeren bir e-posta, ajana bu bilgisayarda bir şey yaptırabilir.",
  "computerReporter.folders.title": "Seçilen klasörler",
  "computerReporter.folders.none": "Klasör seçilmedi",
  "computerReporter.folders.add": "Klasör ekle",
  "computerReporter.folders.remove": "{folder} klasörünü kaldır",
} as const satisfies PartialTranslation<typeof source>;
