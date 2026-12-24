import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "המחשב הזה",
  "computerReporter.loadFailed": "לא ניתן לטעון את ההגדרות של המחשב הזה.",
  "computerReporter.changeFailed": "השינוי לא נשמר.",
  "computerReporter.server.title": "שליחת מצב המחשב הזה אל",
  "computerReporter.server.description":
    "סוכנים שם רואים אותו רק אם נותנים להם גישה. זה עובד כל עוד OpenBot פועל. כדי שימשיך גם כשהחלון סגור, יש להפעיל את ״השארת OpenBot פועל ברקע״ בהגדרות.",
  "computerReporter.server.off": "לשום מקום",
  "computerReporter.value.presence": "בשימוש, לא פעיל, נעול או במצב שינה",
  "computerReporter.value.battery": "סוללה",
  "computerReporter.value.app": "האפליקציה שבחזית ומסך מלא",
  "computerReporter.value.title": "כותרת החלון",
  "computerReporter.value.titleDetail": "היא עלולה להציג טקסט פרטי, כמו נושא של אימייל או הדף שפתוח ב-Chrome.",
  "computerReporter.value.tabs": "כרטיסיות פתוחות בדפדפן של OpenBot",
  "computerReporter.value.call": "מיקרופון או מצלמה בשימוש",
  "computerReporter.actions.title": "מה סוכנים יכולים לעשות כאן",
  "computerReporter.actions.off": "כלום",
  "computerReporter.actions.folders": "תיקיות שנבחרו וקישורים",
  "computerReporter.actions.everything": "הכול",
  "computerReporter.actions.offDetail": "לסוכנים אין דרך נוספת להשתמש במחשב הזה.",
  "computerReporter.actions.foldersDetail":
    "סוכנים עם גישה יכולים לחפש, לקרוא ולפתוח מסמכים בתיקיות שלמטה, ולפתוח קישורים, גם במהלך שגרה.",
  "computerReporter.actions.everythingDetail":
    "סוכנים עם גישה יכולים להריץ פקודות, לשנות קבצים ולהשתמש באפליקציות, גם במהלך שגרה. אימייל עם הוראה נסתרת עלול לגרום לסוכן לעשות משהו במחשב הזה.",
  "computerReporter.folders.title": "תיקיות שנבחרו",
  "computerReporter.folders.none": "לא נבחרה תיקייה",
  "computerReporter.folders.add": "הוספת תיקייה",
  "computerReporter.folders.remove": "הסרת {folder}",
} as const satisfies PartialTranslation<typeof source>;
