import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: "blue" | "amber";
}

export default function StatCard({
  icon: Icon,
  label,
  value,
  tone = "blue",
}: StatCardProps) {
  const iconBox =
    tone === "amber"
      ? "flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600"
      : "flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600";

  return (
    <div className="rounded-3xl bg-white p-5 shadow-xl shadow-blue-100/60">
      <div className="flex items-center gap-3">
        <div className={iconBox}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-xl font-bold text-gray-800">{value}</p>
        </div>
      </div>
    </div>
  );
}