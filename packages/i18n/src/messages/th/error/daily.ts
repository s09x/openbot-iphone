import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "ขณะนี้ใช้ชีวิตประจำวันบนเซิร์ฟเวอร์นี้ไม่ได้",
  "error.daily.updateServer": "อัปเดตเซิร์ฟเวอร์เพื่อใช้ชีวิตประจำวัน",
  "error.daily.address": "ป้อนที่อยู่ที่ขึ้นต้นด้วย https:// และไม่มีพาธ",
  "error.daily.entryGone": "รายการนี้ไม่มีอยู่แล้ว",
  "error.daily.noPhone": "ไม่มี iPhone เชื่อมต่อกับเซิร์ฟเวอร์นี้",
  "error.daily.barkServer": "ป้อนที่อยู่ของเซิร์ฟเวอร์ Bark ของคุณ ซึ่งขึ้นต้นด้วย https://",
  "error.daily.barkDeviceKey": "ป้อนคีย์อุปกรณ์ที่แอป Bark แสดง",
  "error.daily.barkUnreachable": "เข้าถึงเซิร์ฟเวอร์ Bark ไม่ได้ ตรวจสอบที่อยู่",
  "error.daily.barkRefused": "เซิร์ฟเวอร์ Bark ไม่ยอมรับข้อความ ตรวจสอบคีย์อุปกรณ์",
  "error.daily.resultUnreadable": "เซิร์ฟเวอร์อ่านคำตอบของ iPhone ไม่ได้",
  "error.daily.invalid": "คำขอชีวิตประจำวันนี้ไม่ถูกต้อง",
  "error.daily.tooManyExceptions": "เอเจนต์มีข้อยกเว้นได้สูงสุด {limit} รายการ นำออกหนึ่งรายการก่อน",
  "error.daily.onPhone": "iPhone ตรวจสอบเหตุการณ์หรือเงื่อนไขนี้ด้วยตัวเองไม่ได้",
} as const satisfies PartialTranslation<typeof source>;
