import { useState } from "react";
import { ArrowRightLeft, FilePlus2, ListOrdered } from "lucide-react";
import DashboardLayout from "../layout/layout";
import { useStockTransfer } from "../../hooks/stock_transfer_hook";
import NoticeBanner from "../../components/stock/NoticeBanner";
import CreateTransferTab from "../../components/stock_transfer/CreateTransferTab";
import TransferListTab, {
  CancelDialog,
  ReceiveDialog,
} from "../../components/stock_transfer/TransferListTab";

type TabKey = "create" | "list";

const TABS: { key: TabKey; label: string; icon: typeof FilePlus2 }[] = [
  { key: "create", label: "Buat Transfer", icon: FilePlus2 },
  { key: "list", label: "Daftar Dokumen", icon: ListOrdered },
];

export default function StockTransfer() {
  const s = useStockTransfer();
  const [tab, setTab] = useState<TabKey>("create");

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">
            Transfer Stok Antar Toko
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Kirim produk dari satu toko ke toko lain
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
          <ArrowRightLeft className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <NoticeBanner notice={s.notice} />

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-4">
            <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={
                      active
                        ? "flex flex-1 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-600 shadow-sm"
                        : "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:text-gray-800"
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {tab === "create" ? (
            <CreateTransferTab s={s} />
          ) : (
            <TransferListTab s={s} />
          )}
        </div>
      </div>

      <ReceiveDialog s={s} />
      <CancelDialog s={s} />
    </DashboardLayout>
  );
}