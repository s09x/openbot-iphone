import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "חיי היומיום לא זמינים בשרת הזה כרגע.",
  "error.daily.updateServer": "יש לעדכן את השרת כדי להשתמש בחיי היומיום.",
  "error.daily.address": "יש להזין כתובת שמתחילה ב-https:// ואין בה נתיב.",
  "error.daily.entryGone": "הרשומה הזו כבר לא קיימת.",
  "error.daily.noPhone": "לא מחובר iPhone לשרת הזה.",
  "error.daily.barkServer": "יש להזין את הכתובת של שרת ה-Bark שלך. היא מתחילה ב-https://.",
  "error.daily.barkDeviceKey": "יש להזין את מפתח המכשיר שמוצג באפליקציית Bark.",
  "error.daily.barkUnreachable": "לא ניתן להגיע לשרת ה-Bark. יש לבדוק את הכתובת שלו.",
  "error.daily.barkRefused": "שרת ה-Bark לא קיבל את ההודעה. יש לבדוק את מפתח המכשיר.",
  "error.daily.resultUnreadable": "השרת לא הצליח לקרוא את התשובה של ה-iPhone.",
  "error.daily.invalid": "הבקשה הזו של חיי היומיום אינה תקינה.",
  "error.daily.tooManyExceptions": "לסוכן יכולות להיות לכל היותר {limit} חריגות. יש להסיר אחת קודם.",
  "error.daily.onPhone": "ה-iPhone לא יכול לבדוק את האירוע או התנאי הזה בעצמו.",
} as const satisfies PartialTranslation<typeof source>;
