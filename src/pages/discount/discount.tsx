import DashboardLayout from "../layout/layout";
import DiscountPanel from "../setting/DiscountPanel";
import { useStoreId } from "../../context/StoreContext";

/**
 * Halaman Diskon (menu sidebar).
 *
 * Isinya sama dengan panel yang sebelumnya ada di tab Pengaturan > Diskon;
 * data aturan diskon bersifat per toko, jadi toko aktif diambil dari header.
 */
export default function DiscountPage() {
  const { storeId } = useStoreId();

  return (
    <DashboardLayout>
      <div>
        <h1 className="text-xl font-semibold leading-tight text-gray-800">Diskon</h1>
        <p className="text-sm text-gray-500">
          Aturan diskon toko aktif, dipakai otomatis saat checkout
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
        <DiscountPanel storeId={storeId} />
      </div>
    </DashboardLayout>
  );
}
