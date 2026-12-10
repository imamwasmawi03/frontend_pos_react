import {
  PackagePlus,
  PackageMinus,
  ClipboardCheck,
  Bell,
  History,
  type LucideIcon,
} from "lucide-react";
import type { TabKey } from "../../hooks/stock_hook";

const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: "add", label: "Tambah Stok", icon: PackagePlus },
  { key: "reduce", label: "Kurangi", icon: PackageMinus },
  { key: "adjust", label: "Penyesuaian", icon: ClipboardCheck },
  { key: "min", label: "Stok Minimum", icon: Bell },
  { key: "movement", label: "Riwayat Pergerakan", icon: History },
];

interface StockTabsProps {
  tab: TabKey;
  onChange: (t: TabKey) => void;
}

export default function StockTabs({ tab, onChange }: StockTabsProps) {
  return (
    <div className="p-6 pb-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onChange(t.key)}
              className={
                active
                  ? "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 shadow-sm"
                  : "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium text-gray-500 transition hover:text-gray-800"
              }
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}