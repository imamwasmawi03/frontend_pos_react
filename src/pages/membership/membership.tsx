import DashboardLayout from "../layout/layout";
import MembershipPanel from "../setting/MembershipPanel";
import { useStoreId } from "../../context/StoreContext";

/**
 * Halaman Keanggotaan (menu sidebar).
 *
 * Isinya sama dengan panel yang sebelumnya ada di tab Pengaturan >
 * Keanggotaan: tingkat anggota, syarat poin, dan diskon otomatisnya.
 */
export default function MembershipPage() {
  const { storeId } = useStoreId();

  return (
    <DashboardLayout>
      <div>
        <h1 className="text-xl font-semibold leading-tight text-gray-800">Keanggotaan</h1>
        <p className="text-sm text-gray-500">
          Tingkat anggota, syarat poin, dan diskon otomatis saat checkout
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-xl shadow-blue-100/60">
        <MembershipPanel storeId={storeId} />
      </div>
    </DashboardLayout>
  );
}
