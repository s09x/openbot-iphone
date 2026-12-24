import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "ดูว่าคอมพิวเตอร์ของคุณกำลังทำอะไร",
  "status.computer.access": "ใช้คอมพิวเตอร์ของคุณ",
  "status.computer.search": "ค้นหาไฟล์บน {computer}",
  "status.computer.folders": "ดูว่าใช้โฟลเดอร์ใดบน {computer} ได้",
  "status.computer.list": "แสดงรายการในโฟลเดอร์บน {computer}",
  "status.computer.read": "อ่านไฟล์บน {computer}",
  "status.computer.open": "เปิดบางอย่างบน {computer}",
  "status.computer.run": "เรียกใช้คำสั่งบน {computer}",
  "status.computer.write": "เขียนไฟล์บน {computer}",
  "status.computer.screenshot": "จับภาพหน้าจอของ {computer}",
  "status.computer.rename": "เปลี่ยนชื่อ {computer}",
  "status.computer.use": "ใช้แอปบน {computer}",
  "status.computer.detail.path": "ไฟล์หรือโฟลเดอร์",
  "status.computer.detail.words": "คำค้นหา",
  "status.computer.detail.target": "สิ่งที่เปิด",
  "status.computer.detail.command": "คำสั่ง",
  "status.computer.detail.folder": "โฟลเดอร์",
  "status.computer.detail.text": "ข้อความ",
  "status.computer.detail.name": "ชื่อใหม่",
} as const satisfies PartialTranslation<typeof source>;
