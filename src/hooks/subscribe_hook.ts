import { useMemo, useState } from "react";
import {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useSubscribeMutation,
} from "../features/subscribe/subscriptionApi";
import { useGetPaymentMethodsQuery } from "../features/payment_method/paymentMethodApi";
import {
  isPaymentMethodActive,
  type PaymentMethod,
} from "../types/dto_payment_method";
import { useStoreId } from "../context/StoreContext";
import type { InvoiceItem, PlanItem, SubscribeDto } from "../types/dto_subscription";

export type Cycle = "bulanan" | "tahunan";

export const TAX_RATE = 0.11;

const PLAN_RANK: Record<string, number> = {
  starter: 0,
  business: 1,
  enterprise: 2,
};

/** Harga per siklus (sebelum pajak), mengikuti logika backend. */
export function priceFor(plan: PlanItem, cycle: Cycle): number {
  if (cycle === "tahunan") {
    return Math.round(plan.monthly * 12 * (1 - plan.yearly_discount_percent / 100));
  }
  return plan.monthly;
}

/** Harga per bulan yang ditampilkan (setelah diskon tahunan). */
export function perMonth(plan: PlanItem, cycle: Cycle): number {
  if (cycle === "tahunan") {
    return Math.round(plan.monthly * (1 - plan.yearly_discount_percent / 100));
  }
  return plan.monthly;
}

export function taxFor(base: number): number {
  return Math.round(base * TAX_RATE);
}

export function formatDate(d: string | Date): string {
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function daysLeftOf(end: string): number {
  const ms = new Date(end).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function useSubscribe() {
  const plansQuery = useGetPlansQuery();
  const overviewQuery = useGetSubscriptionQuery();
  const { storeId } = useStoreId();
  const payMethodsQuery = useGetPaymentMethodsQuery(
    {
      store_id: storeId ?? 0,
      only_active: true,
      page_size: 100,
      order_by: "id",
    },
    { skip: storeId === null },
  );
  const [subscribe, subscribeState] = useSubscribeMutation();

  const [cycle, setCycle] = useState<Cycle>("bulanan");
  const [selected, setSelected] = useState<PlanItem | null>(null);
  // Dikosongkan sampai daftar metode dari API siap; lalu dipilih metode pertama.
  const [payMethodId, setPayMethodId] = useState("");

  const payMethods: PaymentMethod[] = (payMethodsQuery.data?.data ?? []).filter(
    isPaymentMethodActive,
  );

  // Metode terpilih; fallback ke metode aktif pertama.
  const activePayMethod =
    payMethods.find((m) => m.code === payMethodId) ?? payMethods[0] ?? null;
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const plans = plansQuery.data?.data ?? [];
  const overview = overviewQuery.data?.data ?? null;
  const current = overview?.current ?? null;
  const invoices: InvoiceItem[] = overview?.invoices ?? [];

  // Paket aktif (dicari dari daftar); fallback minimal bila tidak ketemu.
  const activePlan = useMemo(() => {
    if (!current) return null;
    return plans.find((p) => p.id === current.plan_id) ?? null;
  }, [plans, current]);

  const currentPlanId = current?.plan_id ?? "";
  const currentCycle = (current?.billing_cycle ?? "bulanan") as Cycle;
  const renewal = current?.period_end ?? null;
  const daysLeft = current ? daysLeftOf(current.period_end) : 0;
  const progress = current
    ? Math.min(100, Math.max(0, (daysLeft / current.period_days) * 100))
    : 0;

  const buttonLabel = (p: PlanItem) => {
    if (p.id === currentPlanId && cycle === currentCycle) return "Paket Saat Ini";
    if (p.id === currentPlanId) {
      return cycle === "tahunan" ? "Ganti ke Tahunan" : "Ganti ke Bulanan";
    }
    const curRank = PLAN_RANK[currentPlanId] ?? -1;
    const nextRank = PLAN_RANK[p.id] ?? 0;
    return nextRank > curRank ? `Upgrade ke ${p.name}` : `Pilih ${p.name}`;
  };

  const openConfirm = (p: PlanItem) => {
    setNotice("");
    setError("");
    setSelected(p);
  };

  const closeConfirm = () => setSelected(null);

  const confirm = async () => {
    if (!selected) return;
    if (!activePayMethod) {
      setError("Belum ada metode pembayaran aktif.");
      return;
    }
    setError("");
    const body: SubscribeDto = {
      plan_id: selected.id,
      billing_cycle: cycle,
      // Backend menyimpan metode sebagai teks bebas; pakai nama tampilannya.
      payment_method: activePayMethod.name || activePayMethod.code,
    };

    try {
      const res = await subscribe(body).unwrap();
      if (res.data) {
        setNotice(
          `Paket ${res.data.current.plan_name} (${res.data.current.billing_cycle}) aktif sampai ${formatDate(
            res.data.current.period_end
          )}.`
        );
        // Sinkronkan siklus UI dengan siklus yang baru dibayar.
        setCycle(res.data.current.billing_cycle as Cycle);
      }
      closeConfirm();
    } catch (e) {
      const msg =
        (e as { data?: { message?: string } })?.data?.message ??
        "Gagal memproses langganan. Coba lagi.";
      setError(msg);
    }
  };

  const selBase = selected ? priceFor(selected, cycle) : 0;
  const selTax = taxFor(selBase);

  return {
    // data
    plans,
    current,
    activePlan,
    currentPlanId,
    currentCycle,
    renewal,
    daysLeft,
    progress,
    invoices,
    // state
    cycle,
    selected,
    payMethods,
    activePayMethod,
    payMethodId,
    notice,
    error,
    selBase,
    selTax,
    // status
    isLoading:
      plansQuery.isLoading || overviewQuery.isLoading || payMethodsQuery.isLoading,
    isPayMethodsLoading: payMethodsQuery.isLoading,
    isSubmitting: subscribeState.isLoading,
    isError: plansQuery.isError,
    refetch: () => {
      plansQuery.refetch();
      overviewQuery.refetch();
      payMethodsQuery.refetch();
    },
    // handlers
    setCycle,
    setPayMethodId,
    openConfirm,
    closeConfirm,
    confirm,
    buttonLabel,
  };
}

export type { PlanItem, InvoiceItem };