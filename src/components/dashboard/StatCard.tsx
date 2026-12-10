import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import type { FormattedChange } from "../../hooks/dashboard_hook";

interface StatCardProps {
  label: string;
  value: string;
  change: FormattedChange;
  icon: LucideIcon;
  /** Kartu utama dengan latar gradien. */
  featured?: boolean;
  loading?: boolean;
  /** Deret angka untuk grafik mini di belakang kartu utama. */
  sparkline?: number[];
}

/**
 * Kartu statistik Beranda.
 *
 * Gaya "modern minimalis": permukaan bersih dengan garis tepi tipis,
 * angka besar ber-tabular, dan badge perubahan berwarna semantik
 * (hijau = naik, merah = turun).
 */
export default function StatCard({
  label,
  value,
  change,
  icon: Icon,
  featured = false,
  loading = false,
  sparkline,
}: StatCardProps) {
  const points = (sparkline ?? []).map((v, i) => ({ i, v }));
  const showSparkline = featured && points.length > 1;

  return (
    <div
      className={
        featured
          ? "group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 p-5 shadow-lg shadow-blue-500/25 ring-1 ring-blue-700/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/30"
          : "group relative overflow-hidden rounded-2xl border border-gray-200/70 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/70"
      }
    >
      {/* Aksen lembut di pojok kanan atas (kartu biasa). */}
      {!featured && (
        <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-blue-50/70 transition group-hover:bg-blue-100/60" />
      )}

      {/* Glow dekoratif (kartu utama). */}
      {featured && (
        <>
          <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-14 -left-6 h-32 w-32 rounded-full bg-indigo-400/20" />
        </>
      )}

      {/* Grafik mini di belakang angka. */}
      {showSparkline && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 -z-10 opacity-30">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <Area
                type="monotone"
                dataKey="v"
                stroke="rgba(255,255,255,0.9)"
                strokeWidth={2}
                fill="rgba(255,255,255,0.18)"
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div
          className={
            featured
              ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm"
              : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100 transition group-hover:bg-blue-100/80"
          }
        >
          <Icon className="h-5 w-5" />
        </div>

        {change.hasData && (
          <span
            className={
              featured
                ? "flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm"
                : change.up
                  ? "flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100"
                  : "flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-100"
            }
            title="Dibanding periode sebelumnya"
          >
            {change.up ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {change.text}
          </span>
        )}
      </div>

      <p
        className={
          featured
            ? "relative mt-5 text-[11px] font-semibold uppercase tracking-wider text-blue-100"
            : "relative mt-5 text-[11px] font-semibold uppercase tracking-wider text-gray-400"
        }
      >
        {label}
      </p>
      <p
        className={
          featured
            ? "relative mt-1 text-[26px] font-bold leading-tight tracking-tight text-white tabular-nums"
            : "relative mt-1 text-[26px] font-bold leading-tight tracking-tight text-gray-900 tabular-nums"
        }
      >
        {loading ? "…" : value}
      </p>
    </div>
  );
}