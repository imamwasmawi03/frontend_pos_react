// Tipe data publik untuk halaman landing (`/welcome`).
//
// Endpoint berada di `/api/web/public/*`, memakai API key tetapi tidak
// memerlukan login.

import type { PlanItem } from "./dto_subscription";

export interface PublicPlansResponse {
  status: string;
  message: string;
  data: PlanItem[];
}

export interface PublicStoreItem {
  id: number;
  name_store: string;
  addres_store: string;
  /** Waktu toko terdaftar (RFC 3339). */
  created_at: string | null;
}

export interface PublicStores {
  /** Total seluruh toko, bukan hanya toko yang ditampilkan. */
  total: number;
  stores: PublicStoreItem[];
}

export interface PublicStoresResponse {
  status: string;
  message: string;
  data: PublicStores;
}
