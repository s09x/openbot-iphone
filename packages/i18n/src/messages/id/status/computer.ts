import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "Lihat yang sedang dilakukan komputer Anda",
  "status.computer.access": "Gunakan komputer Anda",
  "status.computer.search": "Cari file di {computer}",
  "status.computer.folders": "Lihat folder yang boleh digunakan di {computer}",
  "status.computer.list": "Tampilkan isi folder di {computer}",
  "status.computer.read": "Baca file di {computer}",
  "status.computer.open": "Buka sesuatu di {computer}",
  "status.computer.run": "Jalankan perintah di {computer}",
  "status.computer.write": "Tulis file di {computer}",
  "status.computer.screenshot": "Ambil tangkapan layar {computer}",
  "status.computer.rename": "Ubah nama {computer}",
  "status.computer.use": "Gunakan aplikasi di {computer}",
  "status.computer.detail.path": "File atau folder",
  "status.computer.detail.words": "Kata",
  "status.computer.detail.target": "Membuka",
  "status.computer.detail.command": "Perintah",
  "status.computer.detail.folder": "Folder",
  "status.computer.detail.text": "Teks",
  "status.computer.detail.name": "Nama baru",
} as const satisfies PartialTranslation<typeof source>;
