# kerjain-fe

Frontend **Kerjain** (Next.js App Router).

## Stack (usulan)
- Next.js 14+ (App Router) + TypeScript
- Font: Unbounded (judul), Poppins (teks)
- Palet: #CE8690 Brandied Apricot, #6E2236 Rhododendron, #777F5D Calliste Green, #CCD2AB Aloe Wash, #A47864 Mocha Mousse, #8DACBA Forget-me-not

## Rute
| Rute | Halaman | Prioritas |
|---|---|---|
| `/`, `/harga` | Landing, harga | P1 |
| `/masuk`, `/daftar` | Auth | P0 |
| `/orgs`, `/orgs/baru`, `/gabung/[kode]` | Pilih, buat, gabung organisasi | P0 |
| `/o/[slug]` | Beranda tenant | P0 |
| `/o/[slug]/boards`, `/o/[slug]/boards/[id]` | Daftar board, papan kanban | P0 |
| `/o/[slug]/leaderboard`, `/o/[slug]/log` | Leaderboard, activity log | P0 |
| `/o/[slug]/pengaturan` (+ `/anggota`, `/paket`) | Pengaturan organisasi | P0 |
| `/o/[slug]/radar`, `/o/[slug]/anggota/[id]` | Workload Radar, profil | P1 |
| `/tamu/[token]`, `/o/[slug]/boards/[id]/rekap` | Link tamu, rekap acara | P2 |

Panel: detail tugas, notifikasi (colek), Isolation Inspector (hanya saat `NEXT_PUBLIC_DEMO_MODE=true`).

## Env
`NEXT_PUBLIC_API_URL` (alamat kerjain-be).
