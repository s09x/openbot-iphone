import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Günlük yaşam şu anda bu sunucuda kullanılamıyor.",
  "error.daily.updateServer": "Günlük yaşamı kullanmak için sunucuyu güncelleyin.",
  "error.daily.address": "https:// ile başlayan ve yol içermeyen bir adres girin.",
  "error.daily.entryGone": "Bu kayıt artık yok.",
  "error.daily.noPhone": "Bu sunucuya bağlı bir iPhone yok.",
  "error.daily.barkServer": "Bark sunucunuzun adresini girin. Adres https:// ile başlar.",
  "error.daily.barkDeviceKey": "Bark uygulamasının gösterdiği cihaz anahtarını girin.",
  "error.daily.barkUnreachable": "Bark sunucusuna ulaşılamıyor. Adresini kontrol edin.",
  "error.daily.barkRefused": "Bark sunucusu mesajı kabul etmedi. Cihaz anahtarını kontrol edin.",
  "error.daily.resultUnreadable": "Sunucu, iPhone'un yanıtını okuyamadı.",
  "error.daily.invalid": "Bu günlük yaşam isteği geçerli değil.",
  "error.daily.tooManyExceptions": "Bir ajanın en fazla {limit} istisnası olabilir. Önce birini kaldırın.",
  "error.daily.onPhone": "iPhone bu olayı veya koşulu kendi başına denetleyemez.",
} as const satisfies PartialTranslation<typeof source>;
