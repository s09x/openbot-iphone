import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "צפייה במה שהמחשב שלך עושה",
  "status.computer.access": "שימוש במחשב שלך",
  "status.computer.search": "חיפוש קבצים ב-{computer}",
  "status.computer.folders": "צפייה בתיקיות שמותר להשתמש בהן ב-{computer}",
  "status.computer.list": "הצגת תוכן תיקייה ב-{computer}",
  "status.computer.read": "קריאת קובץ ב-{computer}",
  "status.computer.open": "פתיחת משהו ב-{computer}",
  "status.computer.run": "הרצת פקודה ב-{computer}",
  "status.computer.write": "כתיבת קובץ ב-{computer}",
  "status.computer.screenshot": "צילום מסך של {computer}",
  "status.computer.rename": "שינוי השם של {computer}",
  "status.computer.use": "שימוש באפליקציות ב-{computer}",
  "status.computer.detail.path": "קובץ או תיקייה",
  "status.computer.detail.words": "מילים",
  "status.computer.detail.target": "פותח",
  "status.computer.detail.command": "פקודה",
  "status.computer.detail.folder": "תיקייה",
  "status.computer.detail.text": "טקסט",
  "status.computer.detail.name": "שם חדש",
} as const satisfies PartialTranslation<typeof source>;
