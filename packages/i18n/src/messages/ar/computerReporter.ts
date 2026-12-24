import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "هذا الحاسوب",
  "computerReporter.loadFailed": "تعذّر تحميل إعدادات هذا الحاسوب.",
  "computerReporter.changeFailed": "لم يُحفظ التغيير.",
  "computerReporter.server.title": "إرسال حالة هذا الحاسوب إلى",
  "computerReporter.server.description":
    "لا يراها الوكلاء هناك إلا إذا منحتهم الوصول. يعمل ذلك ما دام OpenBot قيد التشغيل. ليستمر بعد إغلاق النافذة، فعّل «إبقاء OpenBot يعمل في الخلفية» في الإعدادات.",
  "computerReporter.server.off": "لا مكان",
  "computerReporter.value.presence": "قيد الاستخدام أو خامل أو مقفل أو نائم",
  "computerReporter.value.battery": "البطارية",
  "computerReporter.value.app": "التطبيق الظاهر في المقدمة ووضع ملء الشاشة",
  "computerReporter.value.title": "عنوان النافذة",
  "computerReporter.value.titleDetail": "قد يُظهر نصًا خاصًا، مثل موضوع رسالة بريد أو الصفحة المفتوحة في Chrome.",
  "computerReporter.value.tabs": "علامات التبويب المفتوحة في متصفح OpenBot",
  "computerReporter.value.call": "الميكروفون أو الكاميرا قيد الاستخدام",
  "computerReporter.actions.title": "ما يمكن للوكلاء فعله هنا",
  "computerReporter.actions.off": "لا شيء",
  "computerReporter.actions.folders": "المجلدات المختارة والروابط",
  "computerReporter.actions.everything": "كل شيء",
  "computerReporter.actions.offDetail": "لا يحصل الوكلاء على أي طريقة إضافية لاستخدام هذا الحاسوب.",
  "computerReporter.actions.foldersDetail":
    "يمكن للوكلاء المسموح لهم البحث عن المستندات وقراءتها وفتحها في المجلدات أدناه، وفتح الروابط، حتى أثناء مهمة دورية.",
  "computerReporter.actions.everythingDetail":
    "يمكن للوكلاء المسموح لهم تشغيل الأوامر وتغيير الملفات واستخدام التطبيقات، حتى أثناء مهمة دورية. قد تدفع رسالة بريد تحتوي على تعليمات مخفية وكيلًا إلى تنفيذ شيء على هذا الحاسوب.",
  "computerReporter.folders.title": "المجلدات المختارة",
  "computerReporter.folders.none": "لم يُختر أي مجلد",
  "computerReporter.folders.add": "إضافة مجلد",
  "computerReporter.folders.remove": "إزالة {folder}",
} as const satisfies PartialTranslation<typeof source>;
