import { useMemo, useState } from "react";
import {
  useGetPlansQuery,
  useGetSubscribeQrisQuery,
  useGetSubscriptionQuery,
  useSubscribeMutation,
} from "../features/subscribe/subscriptionApi";
import type {
  InvoiceItem,
  PlanItem,
  SubscribeDto,
  SubscribeResult,
} from "../types/dto_subscription";

export type Cycle = "bulanan" | "tahunan";

/** Langkah modal pembayaran: ringkasan dulu, QRIS muncul setelah "Bayar". */
export type PayStep = "confirm" | "qris";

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

/** Pesan error API (RTK Query) menjadi teks yang aman ditampilkan. */
function apiErrorMessage(error: unknown, fallback: string): string {
  return (error as { data?: { message?: string } })?.data?.message ?? fallback;
}

export function useSubscribe() {
  const plansQuery = useGetPlansQuery();
  const overviewQuery = useGetSubscriptionQuery();
  const [subscribe, subscribeState] = useSubscribeMutation();

  const [cycle, setCycle] = useState<Cycle>("bulanan");
  const [selected, setSelected] = useState<PlanItem | null>(null);
  const [step, setStep] = useState<PayStep>("confirm");
  // Tagihan PENDING yang baru dibuat (QRIS + status menunggu verifikasi).
  const [pending, setPending] = useState<SubscribeResult | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // QRIS dinamis hanya diminta saat modal terbuka; nominal mengikuti paket
  // dan siklus yang sedang dipilih.
  const qrisQuery = useGetSubscribeQrisQuery(
    {
      plan_id: selected?.id ?? "",
      billing_cycle: cycle,
    },
    { skip: selected === null },
  );
  const qris = qrisQuery.data?.data ?? null;

  const plans = useMemo(() => plansQuery.data?.data ?? [], [plansQuery.data]);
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
    setStatusMessage("");
    setPending(null);
    setStep("confirm");
    setSelected(p);
  };

  const resetModal = () => {
    setSelected(null);
    setPending(null);
    setStatusMessage("");
    setStep("confirm");
    setError("");
  };

  const closeConfirm = () => resetModal();

  /** Bayar: buat tagihan PENDING lalu tampilkan pop-up QRIS. */
  const pay = async () => {
    if (!selected) return;
    if (!qris) {
      setError("QRIS dinamis belum tersedia. Coba lagi sebentar.");
      return;
    }
    setError("");
    setStatusMessage("");
    const body: SubscribeDto = {
      plan_id: selected.id,
      billing_cycle: cycle,
      payment_method: "QRIS",
    };

    try {
      const res = await subscribe(body).unwrap();
      // Jangan tandai lunas di frontend: tagihan tetap PENDING sampai admin
      // mengonfirmasi pembayaran.
      setPending(res.data ?? null);
      setStep("qris");
    } catch (e) {
      setError(apiErrorMessage(e, "Gagal memproses langganan. Coba lagi."));
    }
  };

  /** Cek apakah admin sudah mengonfirmasi tagihan PENDING ini. */
  const checkStatus = async () => {
    setStatusMessage("");
    const res = await overviewQuery.refetch();
    const invoices = res.data?.data?.invoices ?? [];
    const invoiceId = pending?.invoice.id;
    const paid = invoices.some(
      (invoice) =>
        invoice.id === invoiceId &&
        invoice.payment_status.toUpperCase() === "PAID"
    );

    if (paid) {
      setNotice(
        "Pembayaran dikonfirmasi. Paket langganan Anda sudah aktif."
      );
      resetModal();
    } else {
      setStatusMessage(
        "Pembayaran masih menunggu verifikasi admin. Coba cek lagi nanti."
      );
    }
  };

  const selBase = selected ? priceFor(selected, cycle) : 0;
  const selTax = taxFor(selBase);
  // Nominal dari tagihan PENDING adalah acuan; fallback ke nominal QR/hitungan
  // lokal sebelum tagihan dibuat.
  const selTotal =
    pending?.invoice.total_amount ??
    (qris && !qrisQuery.isFetching ? qris.total_amount : selBase + selTax);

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
    step,
    pending,
    qris,
    notice,
    error,
    statusMessage,
    selBase,
    selTax,
    selTotal,
    // status
    isLoading: plansQuery.isLoading || overviewQuery.isLoading,
    isQrisLoading: qrisQuery.isLoading || qrisQuery.isFetching,
    qrisError: qrisQuery.error
      ? apiErrorMessage(qrisQuery.error, "Gagal memuat QRIS dinamis.")
      : "",
    isSubmitting: subscribeState.isLoading,
    isError: plansQuery.isError,
    refetch: () => {
      plansQuery.refetch();
      overviewQuery.refetch();
      qrisQuery.refetch();
    },
    // handlers
    setCycle,
    openConfirm,
    closeConfirm,
    pay,
    checkStatus,
    buttonLabel,
  };
}

export type { PlanItem, InvoiceItem };
