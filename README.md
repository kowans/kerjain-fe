# kerjain-fe

Frontend **Kerjain**, task board multitenant untuk organisasi mahasiswa dan kepanitiaan.
Dibangun dengan Next.js (App Router) dan berbicara ke API di repo [`kerjain-be`](https://github.com/kowans/kerjain-be).

## Stack
- Next.js 16 + React 19 + TypeScript, Tailwind CSS 4
- Butuh **Node.js 20.9 atau lebih baru** (syarat minimal Next.js 16)
- Font: Unbounded (judul), Poppins (teks), dimuat lewat `next/font/google`
- Palet: #CE8690 Brandied Apricot, #6E2236 Rhododendron, #777F5D Calliste Green, #CCD2AB Aloe Wash,
  #A47864 Mocha Mousse, #8DACBA Forget-me-not

## Menjalankan di laptop
Jalankan backend dulu (lihat README `kerjain-be`, defaultnya `http://localhost:4000/api`), lalu:
```bash
npm install
npm run dev        # http://localhost:3000
```
Kalau backend tidak di `http://localhost:4000/api`, buat `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```
Login pakai akun demo dari seed backend, misalnya `andi@kerjain.test` (Ketua HIMA Informatika, slug `hima-if`)
atau `danu@kerjain.test` (Ketua Panitia Festival Budaya, slug `fesbud-2026`). Passwordnya ada di README backend.

## Env
| Variabel | Isi |
|---|---|
| `NEXT_PUBLIC_API_URL` | Alamat API. Default `http://localhost:4000/api`. Di server diisi `/api` |

Variabel `NEXT_PUBLIC_*` ditanam ke bundle saat `npm run build`, jadi kalau nilainya berubah harus build ulang.
Isolation Inspector tidak diatur dari frontend: menunya selalu ada di "Lainnya", dan halamannya hanya berisi data
kalau backend jalan dengan `DEMO_MODE=true`.

## Halaman
| Rute | Halaman |
|---|---|
| `/`, `/harga` | Landing, daftar paket |
| `/masuk`, `/daftar` | Login, daftar akun |
| `/orgs`, `/orgs/baru` | Pilih organisasi atau gabung pakai kode undangan, buat organisasi baru |
| `/o/[slug]` | Beranda organisasi |
| `/o/[slug]/boards` | Daftar board |
| `/o/[slug]/boards/[boardId]` | Papan kanban (drag and drop antar kolom), panel detail tugas, panel Link Tamu |
| `/o/[slug]/boards/[boardId]/rekap` | Rekap acara |
| `/o/[slug]/leaderboard` | Leaderboard XP mingguan dan sepanjang waktu |
| `/o/[slug]/members`, `/o/[slug]/members/[userId]` | Anggota, profil anggota |
| `/o/[slug]/radar` | Workload Radar (Ketua, Admin, Pembina) |
| `/o/[slug]/log` | Log aktivitas |
| `/o/[slug]/settings` | Pengaturan organisasi, kode undangan, paket |
| `/o/[slug]/inspector` | Isolation Inspector (demo) |
| `/tamu/[token]` | Halaman tamu, baca-saja tanpa login |

Navigasi organisasi: menu utama berisi Beranda, Board, Leaderboard, dan Anggota. Radar, Log aktivitas, Pengaturan,
dan Inspector ada di menu "Lainnya". Ganti organisasi dan menu akun (profil, keluar) ada di bagian atas.

## Link Tamu dan Rekap Acara (paket Kampus)
- **Link Tamu.** Ketua atau Admin membuat link di panel Link Tamu pada halaman board. Siapa pun yang punya link bisa
  melihat papan itu di `/tamu/[token]` tanpa login. Tombol "Ganti link" membuat link lama langsung tidak berlaku.
- **Rekap Acara.** Tombol "Lihat rekap" muncul di daftar board dan di halaman board kalau field `recapAvailable` dari API
  bernilai `true`, yaitu setelah hari H lewat atau board diarsipkan.

Tenant seed belum ada yang di paket Kampus. Ganti dulu paketnya di Pengaturan untuk mencoba kedua fitur ini.

## Struktur
```
app/          halaman (App Router), lihat tabel di atas
components/   TenantShell (navigasi), TaskPanel, GuestLinkPanel, MenuAksi, Dialog, dll.
lib/api.ts    wrapper fetch ke API, token JWT disimpan di localStorage
lib/types.ts  tipe respons API (mengikuti openapi.yaml di kerjain-be)
```

## Deploy ke AWS EC2
Frontend jalan di EC2 yang sama dengan backend. nginx meneruskan `/` ke Next.js (port 3000) dan `/api` ke backend
(contoh konfigurasi nginx ada di README `kerjain-be`).

```bash
npm ci
NEXT_PUBLIC_API_URL=/api npm run build
pm2 start npm --name kerjain-fe -- start    # next start, port 3000
pm2 save
```
Untuk update: `git pull`, build ulang dengan perintah yang sama, lalu `pm2 restart kerjain-fe`.
