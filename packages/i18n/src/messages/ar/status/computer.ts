import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "رؤية ما يفعله حاسوبك",
  "status.computer.access": "استخدام حاسوبك",
  "status.computer.search": "البحث عن ملفات على {computer}",
  "status.computer.folders": "رؤية المجلدات المسموح باستخدامها على {computer}",
  "status.computer.list": "عرض محتوى مجلد على {computer}",
  "status.computer.read": "قراءة ملف على {computer}",
  "status.computer.open": "فتح شيء على {computer}",
  "status.computer.run": "تشغيل أمر على {computer}",
  "status.computer.write": "كتابة ملف على {computer}",
  "status.computer.screenshot": "التقاط لقطة شاشة على {computer}",
  "status.computer.rename": "إعادة تسمية {computer}",
  "status.computer.use": "استخدام التطبيقات على {computer}",
  "status.computer.detail.path": "الملف أو المجلد",
  "status.computer.detail.words": "الكلمات",
  "status.computer.detail.target": "يفتح",
  "status.computer.detail.command": "الأمر",
  "status.computer.detail.folder": "المجلد",
  "status.computer.detail.text": "النص",
  "status.computer.detail.name": "الاسم الجديد",
} as const satisfies PartialTranslation<typeof source>;
