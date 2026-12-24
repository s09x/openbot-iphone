import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "الحياة اليومية غير متاحة على هذا الخادم حاليًا.",
  "error.daily.updateServer": "حدّث الخادم لاستخدام الحياة اليومية.",
  "error.daily.address": "أدخل عنوانًا يبدأ بـ https:// ولا يحتوي على مسار.",
  "error.daily.entryGone": "لم يعد هذا الإدخال موجودًا.",
  "error.daily.noPhone": "لا يوجد iPhone متصل بهذا الخادم.",
  "error.daily.barkServer": "أدخل عنوان خادم Bark الخاص بك. يبدأ بـ https://.",
  "error.daily.barkDeviceKey": "أدخل مفتاح الجهاز الذي يعرضه تطبيق Bark.",
  "error.daily.barkUnreachable": "تعذّر الوصول إلى خادم Bark. تحقق من عنوانه.",
  "error.daily.barkRefused": "لم يقبل خادم Bark الرسالة. تحقق من مفتاح الجهاز.",
  "error.daily.resultUnreadable": "تعذّر على الخادم قراءة رد iPhone.",
  "error.daily.invalid": "طلب الحياة اليومية هذا غير صالح.",
  "error.daily.tooManyExceptions": "يمكن أن يكون للوكيل {limit} استثناء على الأكثر. أزل واحدًا أولًا.",
  "error.daily.onPhone": "لا يستطيع iPhone التحقق من هذا الحدث أو الشرط بمفرده.",
} as const satisfies PartialTranslation<typeof source>;
