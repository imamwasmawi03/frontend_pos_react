import DashboardLayout from "../layout/layout";
import { useStock } from "../../hooks/stock_hook";
import StockTabs from "../../components/stock/StockTabs";
import NoticeBanner from "../../components/stock/NoticeBanner";
import StoreWarning from "../../components/stock/StoreWarning";
import AddStockTab from "../../components/stock/AddStockTab";
import ReduceStockTab from "../../components/stock/ReduceStockTab";
import AdjustTab from "../../components/stock/AdjustTab";
import MinStockTab from "../../components/stock/MinStockTab";
import MovementTab from "../../components/stock/MovementTab";
import SummaryCards from "../../components/stock/SummaryCards";

export default function Stock() {
  const s = useStock();
  const { tab, setTab, summary, notice, storeReady } = s;
  const needsStore = tab === "add" || tab === "reduce" || tab === "adjust";
  return (
    <DashboardLayout>
      {/* Title */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-gray-800">Kelola Stok</h1>
          <p className="text-sm text-gray-500">
            Kelola stok masuk, keluar, penyesuaian, dan riwayatnya
          </p>
        </div>
      </div>

      <SummaryCards summary={summary} />

      {/* Card utama dengan tab */}
      <div className="rounded-3xl bg-white shadow-xl shadow-blue-100/60">
        <StockTabs tab={tab} onChange={setTab} />
        <NoticeBanner notice={notice} />
        {needsStore && <StoreWarning storeReady={storeReady} />}
        {tab === "add" && <AddStockTab s={s} />}
        {tab === "reduce" && <ReduceStockTab s={s} />}
        {tab === "adjust" && <AdjustTab s={s} />}
        {tab === "min" && <MinStockTab s={s} />}
        {tab === "movement" && <MovementTab s={s} />}
      </div>
    </DashboardLayout>
  );
}
