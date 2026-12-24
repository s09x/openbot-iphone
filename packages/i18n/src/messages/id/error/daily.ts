import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "Keseharian saat ini tidak tersedia di server ini.",
  "error.daily.updateServer": "Perbarui server untuk menggunakan Keseharian.",
  "error.daily.address": "Masukkan alamat yang diawali https:// dan tidak memiliki jalur.",
  "error.daily.entryGone": "Entri ini sudah tidak ada.",
  "error.daily.noPhone": "Tidak ada iPhone yang terhubung ke server ini.",
  "error.daily.barkServer": "Masukkan alamat server Bark Anda. Alamat diawali https://.",
  "error.daily.barkDeviceKey": "Masukkan kunci perangkat yang ditampilkan aplikasi Bark.",
  "error.daily.barkUnreachable": "Server Bark tidak dapat dihubungi. Periksa alamatnya.",
  "error.daily.barkRefused": "Server Bark tidak menerima pesan. Periksa kunci perangkat.",
  "error.daily.resultUnreadable": "Server gagal membaca jawaban iPhone.",
  "error.daily.invalid": "Permintaan Keseharian ini tidak valid.",
  "error.daily.tooManyExceptions": "Agen dapat memiliki maksimal {limit} pengecualian. Hapus salah satunya dahulu.",
  "error.daily.onPhone": "iPhone tidak dapat memeriksa sendiri peristiwa atau kondisi ini.",
} as const satisfies PartialTranslation<typeof source>;
