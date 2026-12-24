import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "Komputer ini",
  "computerReporter.loadFailed": "Gagal memuat pengaturan komputer ini.",
  "computerReporter.changeFailed": "Perubahan tidak disimpan.",
  "computerReporter.server.title": "Kirim status komputer ini ke",
  "computerReporter.server.description":
    "Agen di sana hanya melihatnya jika Anda memberi akses. Ini berfungsi selama OpenBot berjalan. Agar tetap aktif saat jendela ditutup, aktifkan “Biarkan OpenBot berjalan di latar belakang” di Pengaturan.",
  "computerReporter.server.off": "Tidak ke mana pun",
  "computerReporter.value.presence": "Digunakan, tidak aktif, terkunci, atau tidur",
  "computerReporter.value.battery": "Baterai",
  "computerReporter.value.app": "Aplikasi di depan dan layar penuh",
  "computerReporter.value.title": "Judul jendela",
  "computerReporter.value.titleDetail":
    "Judul dapat menampilkan teks pribadi, seperti subjek email atau halaman yang terbuka di Chrome.",
  "computerReporter.value.tabs": "Tab yang terbuka di browser OpenBot",
  "computerReporter.value.call": "Mikrofon atau kamera sedang digunakan",
  "computerReporter.actions.title": "Yang boleh dilakukan agen di sini",
  "computerReporter.actions.off": "Tidak ada",
  "computerReporter.actions.folders": "Folder pilihan dan tautan",
  "computerReporter.actions.everything": "Semuanya",
  "computerReporter.actions.offDetail": "Agen tidak mendapat cara tambahan untuk menggunakan komputer ini.",
  "computerReporter.actions.foldersDetail":
    "Agen yang memiliki akses dapat mencari, membaca, dan membuka dokumen di folder di bawah, serta membuka tautan, juga dalam rutinitas.",
  "computerReporter.actions.everythingDetail":
    "Agen yang memiliki akses dapat menjalankan perintah, mengubah file, dan menggunakan aplikasi, juga dalam rutinitas. Email dengan instruksi tersembunyi dapat membuat agen melakukan sesuatu di komputer ini.",
  "computerReporter.folders.title": "Folder pilihan",
  "computerReporter.folders.none": "Belum ada folder yang dipilih",
  "computerReporter.folders.add": "Tambahkan folder",
  "computerReporter.folders.remove": "Hapus {folder}",
} as const satisfies PartialTranslation<typeof source>;
