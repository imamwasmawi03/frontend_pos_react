import { useGetHeaderStoresQuery } from "../features/store/storeApi";
import { useGetStoreSettingQuery } from "../features/store_setting/storeSettingApi";
import { useStoreId } from "../context/StoreContext";
import type { Store } from "../types/dto_store";
import { paperWidthOf } from "../types/dto_store_setting";
import { PAPER_WIDTH, STORE as FALLBACK_STORE, type StoreInfo } from "../utils/print_receipt";

// Sama seperti header: ambil seluruh toko sekali (di-cache RTK Query, tanpa request baru).
const STORE_LIMIT = 100;

/**
 * Info toko untuk struk sesuai toko yang sedang dipilih.
 * - `storeInfo`: toko terpilih (null = belum ada / sedang memuat).
 * - `resolveStore(id?)`: cari toko berdasarkan id (mis. `order.store_id`);
 *   tanpa `id` mengembalikan toko terpilih, lalu `fallback`.
 *
 * Footer dan ukuran kertas diambil dari pengaturan pajak & struk toko terpilih
 * (`/store-setting`).
 */
export function useStoreReceipt(fallback: StoreInfo = FALLBACK_STORE) {
  const { storeId } = useStoreId();
  const { data } = useGetHeaderStoresQuery({
    page: 1,
    page_size: STORE_LIMIT,
    order_by: "id",
    order_direction: "asc",
  });
  // Pengaturan struk hanya untuk toko yang sedang dipilih.
  const { data: settingData } = useGetStoreSettingQuery(storeId ?? 0, {
    skip: storeId === null,
  });
  const setting = settingData?.data ?? null;

  const footer = setting?.receipt_footer?.trim() || fallback.footer;
  const paperWidth = setting ? paperWidthOf(setting.paper_size) : PAPER_WIDTH;

  const stores = data?.data ?? [];

  // Petakan data toko dari API ke info yang dicetak di struk.
  const toStoreInfo = (store: Store): StoreInfo => ({
    // Pakai nama toko asli; bila kosong, tetap beri tanda agar tidak "Nama Toko" palsu.
    name: store.name_store?.trim() || `Toko #${store.id}`,
    address: store.addres_store?.trim() || undefined,
    phone: store.number_store?.trim() || undefined,
    footer,
  });

  const selected = stores.find((s) => s.id === storeId);
  const storeInfo = selected ? toStoreInfo(selected) : null;

  const resolveStore = (id?: number | null): StoreInfo => {
    const target = id != null ? stores.find((s) => s.id === id) : selected;
    return target ? toStoreInfo(target) : storeInfo ?? { ...fallback, footer };
  };

  return {
    storeInfo,
    storeName: storeInfo?.name ?? (storeId ? `Toko #${storeId}` : fallback.name),
    paperWidth,
    resolveStore,
  };
}
