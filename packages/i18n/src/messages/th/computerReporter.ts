import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "คอมพิวเตอร์เครื่องนี้",
  "computerReporter.loadFailed": "โหลดการตั้งค่าของคอมพิวเตอร์เครื่องนี้ไม่สำเร็จ",
  "computerReporter.changeFailed": "บันทึกการเปลี่ยนแปลงไม่สำเร็จ",
  "computerReporter.server.title": "ส่งสถานะของคอมพิวเตอร์เครื่องนี้ไปที่",
  "computerReporter.server.description":
    "เอเจนต์บนเซิร์ฟเวอร์นั้นจะเห็นสถานะเฉพาะเมื่อคุณให้สิทธิ์เข้าถึง ใช้งานได้ขณะที่ OpenBot ทำงานอยู่ หากต้องการให้ทำงานต่อเมื่อปิดหน้าต่าง ให้เปิด “ให้ OpenBot ทำงานในพื้นหลังต่อไป” ในการตั้งค่า",
  "computerReporter.server.off": "ไม่ส่ง",
  "computerReporter.value.presence": "กำลังใช้ ไม่ได้ใช้ ล็อก หรือพัก",
  "computerReporter.value.battery": "แบตเตอรี่",
  "computerReporter.value.app": "แอปที่อยู่ด้านหน้าและการแสดงเต็มหน้าจอ",
  "computerReporter.value.title": "ชื่อหน้าต่าง",
  "computerReporter.value.titleDetail": "อาจแสดงข้อความส่วนตัว เช่น หัวข้ออีเมลหรือหน้าที่เปิดอยู่ใน Chrome",
  "computerReporter.value.tabs": "แท็บที่เปิดอยู่ในเบราว์เซอร์ OpenBot",
  "computerReporter.value.call": "การใช้ไมโครโฟนหรือกล้อง",
  "computerReporter.actions.title": "สิ่งที่เอเจนต์ทำได้ที่นี่",
  "computerReporter.actions.off": "ไม่มี",
  "computerReporter.actions.folders": "โฟลเดอร์ที่เลือกและลิงก์",
  "computerReporter.actions.everything": "ทุกอย่าง",
  "computerReporter.actions.offDetail": "เอเจนต์จะไม่ได้รับวิธีเพิ่มเติมในการใช้คอมพิวเตอร์เครื่องนี้",
  "computerReporter.actions.foldersDetail":
    "เอเจนต์ที่มีสิทธิ์เข้าถึงสามารถค้นหา อ่าน และเปิดเอกสารในโฟลเดอร์ด้านล่าง รวมถึงเปิดลิงก์ได้ แม้อยู่ในงานประจำ",
  "computerReporter.actions.everythingDetail":
    "เอเจนต์ที่มีสิทธิ์เข้าถึงสามารถเรียกใช้คำสั่ง เปลี่ยนแปลงไฟล์ และใช้แอปได้ แม้อยู่ในงานประจำ อีเมลที่มีคำสั่งซ่อนอยู่อาจทำให้เอเจนต์ทำบางอย่างบนคอมพิวเตอร์เครื่องนี้",
  "computerReporter.folders.title": "โฟลเดอร์ที่เลือก",
  "computerReporter.folders.none": "ยังไม่ได้เลือกโฟลเดอร์",
  "computerReporter.folders.add": "เพิ่มโฟลเดอร์",
  "computerReporter.folders.remove": "นำ {folder} ออก",
} as const satisfies PartialTranslation<typeof source>;
