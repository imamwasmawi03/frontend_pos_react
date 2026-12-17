# GUIDE PROJECT — Frontend POS (React)

Panduan kerja untuk developer yang akan melanjutkan, merawat, atau men-deploy
aplikasi frontend ini. Isinya menjelaskan struktur project, alur data, aturan
auth & role, konvensi kode, cara menambah fitur, hingga deployment.

> Dokumen ini ditulis berdasarkan kondisi kode saat ini (branch `main`).
> Jika ada perubahan arsitektur, perbarui dokumen ini di PR yang sama.

---

## 1. Ringkasan

Aplikasi ini adalah **frontend POS multi-toko** berbasis React yang terhubung ke
backend Rust (`backend_pos_rust`) melalui REST API di `/api/web`.

Cakupan fitur utama:

- Landing page publik, pendaftaran, login OTP, verifikasi email, reset password.
- Operasional toko: kasir/POS, pesanan, produk, kategori, supplier, stok,
  transfer stok, pelanggan, hutang, retur, kas & sesi, pengeluaran, presensi,
  pengaduan, diskon, membership/loyalty, WhatsApp.
- Laporan: laporan toko, laporan owner, ringkasan transaksi.
- Platform (SUPER_ADMIN): pendaftar, toko terdaftar, pelanggan berlangganan,
  paket langganan, monitoring sistem, backup database, notifikasi.
- Pengaturan: profil toko, printer, QRIS, pajak/biaya layanan, metode bayar,
  template WhatsApp, dan lain-lain.

Nama aplikasi di `package.json` masih `my-apps-pos`; branding di landing page
memakai `KasirKu`, sedangkan header aplikasi memakai `Kasirin POS`.

---

## 2. Tech Stack

| Area | Teknologi | Catatan |
| --- | --- | --- |
| Build tool | Vite 8 | `@vitejs/plugin-react` (Oxc) |
| UI | React 19 + TypeScript 6 | `jsx: react-jsx` |
| Styling | Tailwind CSS 4 | Tanpa `tailwind.config`; via `@tailwindcss/vite` |
| State global | Redux Toolkit 2 | Slice `auth` + puluhan RTK Query API |
| Data fetching | RTK Query | `createApi` dari `@reduxjs/toolkit/query/react` |
| Routing | React Router 8 | Import dari `react-router` (bukan `react-router-dom`) |
| Ikon | lucide-react | |
| Grafik | recharts | Dashboard & laporan |
| Notifikasi | react-light-notifications | Dibungkus `utils/notification.ts` |
| QR | qrcode | QRIS & barcode |
| Query cache cadangan | `@tanstack/react-query` | Terpasang & provider ada, tetapi **belum dipakai** di halaman |

Versi Node yang disarankan: **Node 22 LTS** (mengikuti `Dockerfile`).

---

## 3. Prasyarat

- Node.js 22+ dan npm.
- Backend berjalan di `http://localhost:3030/api/web`.
  - Lokasi lokal: `../backend_pos_rust`.
- File `.env` berisi konfigurasi API.

---

## 4. Environment Variables

| Variabel | Contoh | Fungsi |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3030/api/web` | Base URL seluruh request API |
| `VITE_API_KEY` | `xxxxxxxx-xxxx-...` | Header `x-api-key` untuk endpoint publik (login, register, refresh, reset password, email, landing) |

Catatan penting:

- `VITE_API_KEY` **bukan rahasia**: nilainya ikut ter-bundle ke browser. Fungsinya
  hanya membatasi endpoint publik, bukan menggantikan JWT.
- Endpoint privat tetap memakai sesi (cookie `HttpOnly` + access token di memori).
- `VITE_*` dibaca **saat build**, bukan saat runtime. Setelah mengubah `.env`,
  jalankan ulang `npm run dev` atau rebuild image Docker.
- `.env` saat ini ikut ter-track git. Untuk perubahan lokal sebaiknya gunakan
  `.env.local` (sudah di-ignore lewat pola `*.local`) dan jangan commit kredensial
  baru.

Contoh `.env`:

```dotenv
VITE_API_URL=http://localhost:3030/api/web
VITE_API_KEY=isi-dengan-public-api-key-backend
```

---

## 5. Menjalankan Project

```powershell
# install dependency
npm install

# development (Vite HMR)
npm run dev

# cek tipe + build produksi
npm run build

# preview hasil build
npm run preview

# lint
npm run lint
```

`npm run build` menjalankan `tsc -b && vite build`, sehingga error TypeScript
menggagalkan build. Perhatikan opsi compiler yang ketat:

- `verbatimModuleSyntax` → import tipe **wajib** memakai `import type`.
- `noUnusedLocals` / `noUnusedParameters` → variabel tak terpakai = error.
- `erasableSyntaxOnly` → jangan memakai `enum`, `namespace`, atau parameter
  properties di constructor.
- Tidak ada path alias (`@/...`); semua import relatif.

`.npmrc` berisi `legacy-peer-deps=true` agar instalasi tetap berhasil dengan
kombinasi peer dependency saat ini.

---

## 6. Struktur Folder

```text
frontend_pos_react/
├── index.html
├── vite.config.ts
├── Dockerfile
├── compose.yml
├── nginx.conf
├── .env / .env.production
└── src/
    ├── main.tsx                 # entry: provider + router
    ├── App.tsx                  # landing page publik (/welcome)
    ├── Providers.tsx            # Redux, React Query, Session, Store, host dialog
    ├── AuthBootstrap.tsx        # memulihkan sesi dari cookie refresh
    ├── Guard.tsx                # guard login + guard role halaman
    ├── routes/index.tsx         # definisi seluruh route
    ├── features/                # lapisan API per domain (RTK Query)
    │   ├── auth/
    │   ├── product/productApi.ts
    │   ├── refresh/refreshTokenApi.ts
    │   └── ...
    ├── hooks/                   # custom hook per halaman (state + handler)
    ├── pages/                   # komponen halaman + layout
    │   ├── layout/              # header, sidebar, mobile menu, menu.ts
    │   ├── pos/pos.tsx
    │   └── ...
    ├── components/              # komponen reusable per domain
    │   ├── ui/                  # ConfirmHost, NotifyHost
    │   ├── stock/
    │   └── ...
    ├── context/
    │   ├── SessionContext.tsx   # role & sesi turunan
    │   └── StoreContext.tsx     # toko terpilih (localStorage)
    ├── store/
    │   ├── store.ts             # configureStore + semua reducer/middleware
    │   └── hooks.ts             # typed useAppDispatch/useAppSelector
    ├── types/                   # DTO request/response per domain
    ├── utils/                   # helper lintas fitur
    └── assets/
```

### Pola lapisan

```text
pages/xxx.tsx
   └── hooks/xxx_hook.ts        (state UI, handler, validasi, gabung data)
          └── features/xxx/xxxApi.ts   (endpoint + cache tag)
                 └── types/dto_xxx.ts  (tipe request/response)
```

Tidak semua halaman memakai hook (beberapa halaman kecil langsung memakai
query/mutation), tetapi pola di atas adalah standar yang dipakai sebagian besar
fitur seperti `product`, `stock`, `customer`, dan `pos`.

---

## 7. Bootstrap Aplikasi

Urutan provider di `src/main.tsx` + `src/Providers.tsx`:

```text
StrictMode
└── Redux Provider
    └── QueryClientProvider        (belum dipakai untuk fetching)
        └── SessionProvider         (role, userId, isOwner, canAccess)
            └── StoreProvider       (storeId terpilih)
                └── AuthBootstrap   (restore sesi via /auth/refresh-token)
                    └── RouterProvider
                        └── Guard   (login + role)
```

`NotifyHost` dan `ConfirmHost` dipasang global agar toast dan dialog konfirmasi
bisa dipanggil dari mana saja tanpa prop drilling.

---

## 8. Alur Auth & Sesi

### 8.1 Login dua langkah (OTP)

1. `POST /auth/login` (email + password) → backend mengembalikan `challenge_id`,
   belum ada token.
2. Frontend menyimpan challenge (`features/auth/otpChallenge.ts`) dan membuka
   `/verify-code`.
3. `POST /auth/verify-otp` (challenge + OTP) → `{ user, token }`.
4. Token disimpan **hanya di memori Redux** (`authSlice`), user disimpan di
   Redux. Refresh token dikirim backend sebagai cookie `HttpOnly`.

### 8.2 Sesi saat reload

`AuthBootstrap` memanggil `POST /auth/refresh-token` bila ada jejak sesi di
`localStorage` (`utils/sessionHint.ts`). Hasilnya:

- `authenticated` → `setCredentials`.
- `anonymous` (401/403) → jejak sesi dihapus, user dianggap belum login.
- `offline` (5xx/jaringan) → jejak sesi dipertahankan untuk percobaan berikutnya.

Satu promise dipakai bersama agar endpoint refresh yang merotasi token tidak
dipanggil dua kali (mis. akibat React StrictMode).

### 8.3 Refresh otomatis saat 401

Ada **dua** implementasi base query dengan re-auth:

| File | Dipakai oleh | Perilaku |
| --- | --- | --- |
| `features/auth/refreshToken.ts` | `authApi` saja | Set `Authorization: Bearer` dari Redux + API key; refresh sukses → `setCredentials` |
| `features/refresh/refreshTokenApi.ts` | Hampir semua API domain | Credentials cookie + API key; refresh sukses → ulangi request; gagal → `POST /auth/logout` lalu redirect `/signin` |

Keduanya memakai satu promise global agar request 401 bersamaan hanya memicu
satu refresh. Saat menambah API baru, **ikuti mayoritas**: import
`baseQueryWithReauth` dari `features/refresh/refreshTokenApi`.

### 8.4 Logout

`components/auth/Logoutbutton.tsx` memanggil endpoint logout, membersihkan
Redux, lalu mengarahkan ke `/signin`. Listener middleware di `store.ts`
menyinkronkan `sessionHint` setiap kali `setCredentials`/`clearCredentials`
dipanggil, sehingga semua jalur logout ikut bersih.

### 8.5 Kedaluwarsa token

`SessionContext` membaca klaim `exp` dari JWT (`utils/AuthMe.ts`) dan memasang
timer untuk `clearCredentials` saat token kedaluwarsa. `Guard` akan redirect ke
`/signin` bila sudah tidak terautentikasi.

> Access token tidak pernah ditulis ke `localStorage`/cookie oleh frontend.
> Jangan menambahkan penyimpanan token di storage tanpa alasan keamanan yang
> jelas.

---

## 9. Role & Hak Akses

Sumber tunggal role ada di `src/utils/roles.ts` dan **harus sama dengan backend**.

Role yang dikenal:

```text
SUPER_ADMIN, OWNER, MANAGER, CASHIER, EMPLOYEE
```

Alias lama yang dinormalisasi: `CHASIER` / `KASIR` → `CASHIER`.

### 9.1 Matriks akses halaman

| Kelompok | Halaman | SUPER_ADMIN | OWNER | MANAGER | CASHIER | EMPLOYEE |
| --- | --- | --- | --- | --- | --- | --- |
| Platform | `/registrants`, `/registered-stores`, `/subscribers`, `/transactions`, `/system-monitoring`, `/database-backups`, `/notifications`, `/subscription-plans` | ✅ | ❌ | ❌ | ❌ | ❌ |
| Beranda | `/dashboard` | ✅ | ✅ | ✅ | ❌ | ❌ |
| Khusus owner | `/category`, `/owner-report` | ❌ | ✅ | ❌ | ❌ | ❌ |
| Pengelola toko | `/product`, `/supplier`, `/point`, `/discount`, `/membership`, `/stock`, `/stock-transfer`, `/employee`, `/store`, `/report`, `/expense`, `/user`, `/subscribe`, `/whatsapp`, `/whatsapp-messaging` | ❌ | ✅ | ✅ | ❌ | ❌ |
| Operasional kasir | `/pos`, `/order`, `/customer`, `/debt`, `/cash`, `/return`, `/setting` | ❌ | ✅ | ✅ | ✅ | ❌ |
| Presensi | `/attendance` | ❌ | ✅ | ✅ | ✅ | ✅ |
| Pengaduan | `/complaints` | ✅ | ✅ | ✅ | ✅ | ❌ |

Catatan:

- SUPER_ADMIN memakai menu platform sendiri dan **tidak** membuka fitur
  operasional toko.
- MANAGER boleh membuka `/product` untuk assign produk ke tokonya, tetapi
  create/update/delete master tetap ditolak backend.
- Halaman awal tiap role ditentukan `homePathFor()`: OWNER/MANAGER → `/dashboard`,
  CASHIER → `/pos`, EMPLOYEE → `/attendance`, SUPER_ADMIN → `/dashboard`.
- Backend tetap otoritas akhir (role guard di API). Guard frontend hanya untuk
  UX, bukan pengamanan data.

### 9.2 Menu sidebar

`pages/layout/menu.ts` menyimpan dua set menu:

- `MENU_SECTIONS` → operasional toko.
- `SUPER_ADMIN_MENU_SECTIONS` → platform.

`useVisibleMenuSections()` memfilter item dengan `canAccess(role, page)`, jadi
item yang tidak berhak tidak tampil. Jika menambah halaman baru, tambahkan
`NavPermission`, aturan di `canAccess`, entri route, dan item menu.

---

## 10. Routing

File: `src/routes/index.tsx`.

### 10.1 Route publik

| Path | Komponen |
| --- | --- |
| `/` | redirect ke `/welcome` |
| `/welcome` | `App.tsx` (landing) |
| `/signin`, `/signup` | login & daftar |
| `/forgot-password`, `/reset-password` | reset password |
| `/verify-email`, `/verify-code` | verifikasi email & OTP |

### 10.2 Route privat

Route privat dibungkus `<Guard />` (wajib login), lalu dikelompokkan berdasarkan
izin halaman yang identik:

```tsx
const groupedByPage = [
  { guard: "pos", pages: ["pos", "customer", "debt", "cash", "return"] },
  { guard: "product", pages: ["product", "category"] },
  { guard: "owner_report", pages: ["owner_report"] },
  { guard: "plans", pages: ["plans", "subscribers"] },
  { guard: "registrants", pages: ["registrants", "registered_stores", "transactions", "system_monitoring", "database_backup", "notifications"] },
  { guard: "dashboard", pages: ["dashboard"] },
  { guard: "order", pages: ["order", "setting"] },
  { guard: "attendance", pages: ["attendance"] },
  { guard: "complaints", pages: ["complaints"] },
  { guard: "store", pages: ["employee", "store", "report", "expense", "user", "subscribe", "stock", "stock_transfer", "supplier", "discount", "membership", "point", "whatsapp", "whatsapp_messaging"] },
];
```

`<Guard page="..." />` hanya memeriksa izin **halaman guard**. Artinya, bila dua
halaman digabung dalam satu grup tetapi aturan `canAccess` keduanya berbeda,
halaman bisa tetap dibuka lewat URL langsung meski tidak muncul di menu.
Contoh saat ini: `/category` satu grup dengan `/product`, sehingga MANAGER bisa
membuka `/category` via URL walaupun menu Kategori disembunyikan. Backend tetap
menolak operasi yang tidak berhak. Jika ingin menutup celah UX ini, pisahkan
grup route atau ubah `Guard` agar memeriksa izin halaman anak.

### 10.3 404

Semua path privat yang tidak dikenal menampilkan `pages/404/NotFound.tsx` di
dalam layout.

---

## 11. State Management

### 11.1 Redux

- `authSlice` — satu-satunya slice "manual": `user`, `token`, `isInitialized`.
- Puluhan RTK Query API diregistrasi di `store/store.ts` (reducer + middleware).
  **Setiap API baru wajib ditambahkan di dua tempat**: `reducer` dan
  `middleware.concat(...)`.
- `store/hooks.ts` menyediakan typed hook (`useAppDispatch`, `useAppSelector`).

### 11.2 Context

- `SessionContext` — role kanonik, `isOwner`, `isSuperAdmin`,
  `canViewAllStoreData`, `canAccess(page)`, dan `clearSession`.
- `StoreContext` — toko terpilih di header. Disimpan di `localStorage` dengan
  key `selected_store_id`; `null` berarti "Semua Toko". Header otomatis memilih
  toko pertama bila belum ada, dan `storeId` dipakai sebagai parameter query
  pada halaman yang butuh konteks toko.

### 11.3 RTK Query

Semua domain memakai RTK Query dengan tag-based invalidation. Contoh:
`tagTypes: ["Product"]`, list memberi tag `{ type: "Product", id: "LIST" }`,
mutation menginvalidasi list/detail. Cache default beberapa menit
(`keepUnusedDataFor: 300`) dan `refetchOnReconnect: true`.

Pola pencarian & paginasi:

- Pencarian dan paginasi dilakukan **di server** (query params).
- Debounce input dengan `utils/useDebounce.ts`.
- Gunakan `skipToken` untuk query yang bergantung pada data lain (contoh:
  `hooks/header_hook.ts` melewati query toko untuk SUPER_ADMIN).

### 11.4 Catatan TanStack Query

`QueryClientProvider` dipasang di `Providers.tsx`, tetapi belum ada pemakaian
`useQuery` di `src/`. Jika tidak berencana memakainya, dependency ini bisa
dihapus agar bundle lebih ramping.

---

## 12. Lapisan API & Tipe

### 12.1 Anatomi file API

Contoh `features/product/productApi.ts`:

```ts
export const productApi = createApi({
  reducerPath: "productApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Product"],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    getProducts: builder.query<ProductListResponse, ProductListParams | void>({
      query: (params) => ({ url: "product", params: params ?? undefined }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: "Product" as const, id })),
              { type: "Product", id: "LIST" },
            ]
          : [{ type: "Product", id: "LIST" }],
    }),
    createProduct: builder.mutation<ProductResponse, ProductMutationBody>({
      query: (body) => ({ url: "product", method: "POST", body }),
      invalidatesTags: [{ type: "Product", id: "LIST" }],
    }),
  }),
});
```

Ketentuan:

- `baseQuery` memakai `baseQueryWithReauth` (kecuali endpoint publik murni).
- URL **relatif tanpa slash awal** (mis. `"product"`, bukan `"/product"`)
  karena `VITE_API_URL` sudah berisi `/api/web`. Sebagian file auth memakai
  leading slash dan tetap bekerja, tetapi ikuti gaya mayoritas.
- Response umumnya berbentuk `{ status, data, pagination }`.
- Harga dikirim/diterima sebagai **string** (mis. `"15000"`), bukan number.
- Simpan tipe request/response di `types/dto_<domain>.ts`, bukan di file API.

### 12.2 Domain API yang tersedia

`auth`, `register`, `password-reset`, `refresh`, `product`, `category`,
`store`, `store_product`, `store_setting`, `store_qris`, `user`, `employee`,
`customer`, `debt`, `stock`, `stock_transfer`, `pos`, `checkout`, `order`,
`dashboard`, `report`, `owner_report`, `subscription`, `payment_method`,
`discount`, `membership`, `loyalty`, `expense`, `attendance`, `cash`, `return`,
`supplier`, `super_admin`, `complaint`, `notification`, `landing`, `whatsapp`,
`whatsapp_messaging`.

Beberapa nama file tidak konsisten dan perlu diingat:

- `features/order/oderApi.ts` (typo `oder`) mengekspor `orderApi`.
- `features/expense/storeExpenseApi.ts` untuk pengeluaran toko.
- `features/membership/membershipTierApi.ts` untuk tier keanggotaan.
- `features/loyalty/loyaltyApi.ts` untuk member & point.

---

## 13. UI, Layout, dan Komponen

### 13.1 Layout

- Halaman operasional umumnya membungkus konten dengan
  `pages/layout/layout.tsx` (`DashboardLayout`), yang berisi `Header` +
  `Sidebar`.
- POS memakai `Header` langsung tanpa sidebar karena butuh area layar penuh.
- Header menampilkan pemilih toko, notifikasi, dan identitas user.
- Mobile menu memakai panel bawah (`mobile_menu.tsx`).

### 13.2 Gaya visual

Tailwind CSS 4 dengan bahasa desain konsisten:

- Warna utama biru (`blue-600`), latar `gray-100`, kartu putih.
- Sudut besar: `rounded-2xl` / `rounded-3xl`.
- Shadow lembut: `shadow-xl shadow-blue-100/60`.
- Teks UI berbahasa Indonesia.
- Gunakan ikon `lucide-react`.

### 13.3 Notifikasi & konfirmasi

Jangan memakai `alert()`/`confirm()` bawaan browser.

```ts
import { notify } from "../utils/notification";
notify.success("Produk ditambahkan.");
notify.error(message);

import { confirmDialog } from "../utils/confirm";
const ok = await confirmDialog({
  title: "Hapus produk",
  message: `Hapus produk "${p.name}"?`,
  confirmText: "Hapus",
  variant: "danger",
});
```

### 13.4 Form

- Semua field form disimpan sebagai string di state, konversi ke number saat
  submit.
- Validasi dasar di handler; tampilkan pesan error di dalam form.
- Pesan error API diambil dari `err.data.message`.
- Setelah sukses: invalidasi tag/refetch, reset form, tutup modal, tampilkan toast.
- Unggah gambar memakai `FormData` hanya saat ada file baru; jika tidak, kirim JSON.

### 13.5 Utilitas penting

| File | Fungsi |
| --- | --- |
| `utils/formatDate.ts` | Format tanggal Indonesia |
| `utils/imageUrl.ts` | Resolve URL gambar dari backend |
| `utils/useDebounce.ts` | Debounce pencarian |
| `utils/barcode.ts`, `barcodePrint.ts` | Barcode & cetak label |
| `utils/print_receipt.ts`, `ble_printer.ts` | Cetak struk & printer BLE |
| `hooks/use_barcode_camera.ts` | Scan barcode via kamera |
| `utils/roles.ts` | Role, label, dan `canAccess` |
| `utils/navigation.ts` | Halaman awal per role & redirect setelah login |
| `utils/Cookies.ts` | Helper cookie legacy (bukan tempat token sesi) |

---

## 14. Cara Menambah Fitur Baru

Contoh: fitur "Promo".

### Langkah 1 — Tipe DTO

Buat `src/types/dto_promo.ts`:

```ts
export interface Promo {
  id: number;
  name: string;
  discount_percent: number;
}

export interface PromoListResponse {
  status: string;
  data: Promo[];
  pagination: {
    current_page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
}

export interface CreatePromoDto {
  name: string;
  discount_percent: number;
}
```

### Langkah 2 — API

Buat `src/features/promo/promoApi.ts`:

```ts
import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";
import type { CreatePromoDto, PromoListResponse } from "../../types/dto_promo";

export const promoApi = createApi({
  reducerPath: "promoApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Promo"],
  endpoints: (builder) => ({
    getPromos: builder.query<PromoListResponse, void>({
      query: () => ({ url: "promo" }),
      providesTags: [{ type: "Promo", id: "LIST" }],
    }),
    createPromo: builder.mutation<PromoListResponse, CreatePromoDto>({
      query: (body) => ({ url: "promo", method: "POST", body }),
      invalidatesTags: [{ type: "Promo", id: "LIST" }],
    }),
  }),
});

export const { useGetPromosQuery, useCreatePromoMutation } = promoApi;
```

### Langkah 3 — Registrasi di store

Edit `src/store/store.ts`:

```ts
import { promoApi } from "../features/promo/promoApi";

// di reducer:
[promoApi.reducerPath]: promoApi.reducer,

// di middleware:
promoApi.middleware,
```

### Langkah 4 — Hook halaman (opsional tapi disarankan)

Buat `src/hooks/promo_hook.ts` yang menggabungkan state UI, query/mutation,
pagination, validasi, dan handler. Kembalikan objek datar yang siap dipakai
halaman (lihat `hooks/product_hook.ts` sebagai contoh lengkap).

### Langkah 5 — Halaman

Buat `src/pages/promo/promo.tsx`:

```tsx
import DashboardLayout from "../layout/layout";
import { useGetPromosQuery } from "../../features/promo/promoApi";

export default function Promo() {
  const { data, isLoading } = useGetPromosQuery();

  return (
    <DashboardLayout>
      <h1 className="text-xl font-semibold text-gray-800">Promo</h1>
      {isLoading ? <p>Memuat...</p> : null}
      {/* tabel / kartu */}
    </DashboardLayout>
  );
}
```

### Langkah 6 — Route & izin

1. Tambah `"promo"` ke union `NavPermission` di `utils/roles.ts`.
2. Tambah aturan di `canAccess` (mis. OWNER & MANAGER).
3. Tambah entri di array `pages` pada `routes/index.tsx`:

```tsx
{ path: "promo", element: <Promo />, page: "promo" },
```

4. Masukkan `"promo"` ke grup route yang tepat di `groupedByPage`.
5. Tambah item menu di `pages/layout/menu.ts` jika perlu tampil di sidebar.
6. Tambah path ke `PATH_TO_PAGE` di `utils/navigation.ts` bila ingin redirect
   balik setelah login mendukung halaman ini.

### Langkah 7 — Verifikasi

```powershell
npm run build
npm run lint
```

Uji juga:

- Buka halaman dengan role yang berhak dan tidak berhak.
- Refresh halaman (sesi harus pulih).
- Operasi create/update/delete memicu refetch list.
- Error API tampil sebagai toast/pesan, bukan layar kosong.

---

## 15. Konvensi Kode

- **Bahasa**: teks UI, komentar, dan pesan error dalam Bahasa Indonesia.
- **Penamaan**:
  - File page: huruf kecil (`product.tsx`, `stock_transfer.tsx`), beberapa
    memakai PascalCase (`OwnerReport.tsx`, `Complaints.tsx`).
  - Hook: `snake_case` diakhiri `_hook.ts` (`product_hook.ts`, `pos_hook.ts`).
  - API: `<domain>Api.ts`; tipe: `dto_<domain>.ts`.
  - Komponen: PascalCase.
- **Import tipe** wajib `import type` (karena `verbatimModuleSyntax`).
- **Jangan** menambah `any` baru bila tipe bisa dibuat; error API boleh
  di-cast sempit seperti pola yang ada.
- **Jangan** menyimpan token di storage; token hanya di Redux.
- **Jangan** memanggil endpoint dengan URL absolut; gunakan path relatif.
- **Format uang**: tampilkan dengan `Intl.NumberFormat("id-ID", ...)` atau helper
  yang sudah ada; kirim ke API sebagai string.
- **Paginasi**: selalu baca `data.pagination`, jangan menghitung total di client.
- **Komentar**: jelaskan alasan/keputusan non-obvious, bukan mengulang kode.

---

## 16. Deployment (Docker + Nginx)

### 16.1 Arsitektur

```text
Browser
  └── nginx:80 (container trixora_frontend)
        ├── /            → static SPA (dist/) + fallback index.html
        └── /api/web/*   → proxy ke http://trixora_app:3030/api/web/*
```

- `nginx.conf` menangani SPA fallback dan proxy API.
- Frontend dan backend harus berada di network Docker yang sama
  (`BACKEND_NETWORK`, default `trixora-pos_default`).
- Port host: `8080` → container `80`.

### 16.2 Build args

`Dockerfile` menerima argumen build:

```text
VITE_API_URL=/api/web
VITE_API_KEY=<public api key>
```

Nilai ini **dibekukan saat build**. Untuk mengganti API URL/API key di produksi,
rebuild image (bukan hanya restart container).

### 16.3 Perintah

```powershell
# build & jalankan
docker compose --env-file .env.production up -d --build

# cek status
docker compose ps

# lihat log frontend
docker logs --tail 30 trixora_frontend

# smoke test
curl.exe -i http://localhost:8080

# hentikan sementara (data tetap)
docker compose stop

# hapus container & network (volume tetap)
docker compose down
```

Backend dijalankan terpisah dari `../backend_pos_rust`. Urutan yang disarankan:
backend dulu, lalu frontend.

---

## 17. Checklist Sebelum Rilis

- [ ] `npm run build` dan `npm run lint` bersih.
- [ ] `.env`/build args mengarah ke API yang benar.
- [ ] Login OTP, refresh saat reload, dan logout berjalan.
- [ ] Redirect per role benar (OWNER, MANAGER, CASHIER, EMPLOYEE, SUPER_ADMIN).
- [ ] Menu sidebar sesuai role; halaman terlarang tidak bisa dibuka.
- [ ] CRUD utama memicu refetch (tag RTK Query benar).
- [ ] Form menampilkan error API dengan jelas.
- [ ] Halaman penting diuji di layar kecil (POS & tabel).
- [ ] Tidak ada `console.log`/kredensial baru yang ikut commit.
- [ ] Endpoint `/api/web` dapat diakses dari container frontend.
- [ ] `GUIDE_PROJECT.md` diperbarui bila ada perubahan arsitektur.

---

## 18. Troubleshooting

### Request API 401 berulang

- Pastikan `VITE_API_URL` benar dan backend hidup.
- Pastikan request memakai `credentials: "include"` (sudah default di base query).
- Backend harus mengizinkan CORS dengan credentials dan origin frontend.
- Cek cookie `auth_token`/refresh di DevTools → Application → Cookies.
- Pastikan tidak ada dua proses refresh bersamaan; gunakan base query yang sama.

### Login berhasil tapi langsung kembali ke `/signin`

- Cek respons `/auth/verify-otp` berisi `token` dan `user`.
- Cek token bisa di-decode dan memiliki klaim `exp`, `role`, serta id user.
- `SessionContext` akan logout otomatis jika `exp` sudah lewat.

### Setelah build, halaman 404 saat refresh

- Pastikan `nginx.conf` memakai `try_files $uri $uri/ /index.html;`.
- Jangan membuka `dist/index.html` langsung via `file://`.

### Perubahan `.env` tidak berpengaruh di Docker

- `VITE_*` bersifat build-time. Jalankan ulang `docker compose build` /
  `up -d --build`, bukan hanya restart.

### `npm install` gagal karena peer dependency

- Pastikan `.npmrc` berisi `legacy-peer-deps=true`, atau jalankan
  `npm ci --legacy-peer-deps`.

### Error TypeScript aneh saat menambah kode

- Gunakan `import type` untuk tipe.
- Hapus import/variabel tak terpakai.
- Jangan memakai `enum`, `namespace`, atau parameter properties.
- Import router dari `react-router`, bukan `react-router-dom`.

### Halaman toko kosong / pemilih toko tidak muncul

- User harus punya toko dalam scope-nya.
- SUPER_ADMIN memang tidak memakai konteks toko
  (`useGetHeaderStoresQuery` di-skip).
- `storeId` tersimpan di `localStorage` (`selected_store_id`); hapus key tersebut
  untuk mengulang pemilihan dari awal.

### Notifikasi tidak tampil

- Pastikan `NotifyHost` masih terpasang di `Providers.tsx`.
- Gunakan `notify.*`, bukan `NotificationManager` langsung, agar durasi dan
  judul konsisten.
- CSS library diimpor di `main.tsx`
  (`react-light-notifications/lib/main.css`).

---

## 19. Catatan Teknis & Utang Teknis

Hal-hal yang perlu diketahui sebelum melakukan refactor besar:

1. **Dua implementasi refresh token** (`features/auth/refreshToken.ts` dan
   `features/refresh/refreshTokenApi.ts`). Pertimbangkan menyatukan agar
   perilaku konsisten.
2. **Route guard per grup**, bukan per halaman. Lihat catatan di bagian
   Routing; bisa membuat halaman terbuka lewat URL meski tidak ada di menu.
3. **TanStack Query belum dipakai**; provider dan dependency masih ada.
4. **README.md masih template Vite**; dokumen ini adalah panduan utama.
5. **`.env` ikut ter-track** dan berisi API key. Rotasi bila pernah bocor dan
   pertimbangkan memindahkan konfigurasi ke `.env.local`/secret manager.
6. **Belum ada test otomatis/CI** di repo frontend. Minimal jalankan
   `npm run build` + `npm run lint` sebelum merge.
7. **Nama halaman/folder tidak seragam** (huruf kecil vs PascalCase). Ikuti
   nama yang sudah ada di folder tujuan agar konsisten.
8. **`orderApi` berada di `oderApi.ts`**; jangan membuat file duplikat.
9. **Beberapa komponen besar** (mis. `pos.tsx`, `whatsapp_messaging.tsx`)
   menyatukan banyak UI dan logika. Untuk perubahan besar, pertimbangkan
   memecah ke `components/<domain>/` dan hook.
10. **Branding belum seragam** (`my-apps-pos`, `KasirKu`, `Kasirin POS`,
    `trixora`). Samakan saat menyiapkan rilis.

---

## 20. Referensi Cepat

| Kebutuhan | Lokasi |
| --- | --- |
| Tambah route | `src/routes/index.tsx` |
| Tambah izin halaman | `src/utils/roles.ts` |
| Tambah menu sidebar | `src/pages/layout/menu.ts` |
| Tambah API | `src/features/<domain>/<domain>Api.ts` + `src/store/store.ts` |
| Tambah tipe | `src/types/dto_<domain>.ts` |
| Layout halaman | `src/pages/layout/layout.tsx` |
| Role & sesi | `src/context/SessionContext.tsx` |
| Toko terpilih | `src/context/StoreContext.tsx` |
| Toast | `src/utils/notification.ts` |
| Dialog konfirmasi | `src/utils/confirm.ts` |
| Base query + refresh | `src/features/refresh/refreshTokenApi.ts` |
| Guard login/role | `src/Guard.tsx` |
| Env | `.env`, `.env.production` |
| Deploy | `Dockerfile`, `compose.yml`, `nginx.conf` |
