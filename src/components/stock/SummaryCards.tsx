import { AlertTriangle, CheckCircle2, Package } from "lucide-react";
import StatCard from "./StatCard";

interface SummaryCardsProps {
  summary: { registered: number; safe: number; low: number };
}

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard icon={Package} label="Produk terdaftar" value={summary.registered} />
      <StatCard icon={CheckCircle2} label="Stok aman" value={summary.safe} />
      <StatCard
        icon={AlertTriangle}
        label="Stok menipis / habis"
        value={summary.low}
        tone="amber"
      />
    </div>
  );
}