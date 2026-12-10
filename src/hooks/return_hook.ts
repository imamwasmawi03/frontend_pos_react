import { useMemo, useState, type FormEvent } from "react";
import {
  useApproveReturnMutation,
  useCreateReturnMutation,
  useGetAuditLogsQuery,
  useGetReturnsQuery,
  useLazyLookupInvoiceQuery,
  useRejectReturnMutation,
} from "../features/return/returnApi";
import {
  RETURN_ITEM_CONDITIONS,
  type CreateReturnItemDto,
  type InvoiceLookup,
  type ReturnItemCondition,
  type ReturnStatus,
  type SalesReturn,
} from "../types/dto_return";
import { useStoreId } from "../context/StoreContext";

export const PAGE_SIZE = 10;

/** Baris retur yang sedang diisi kasir untuk satu item invoice. */
export interface ReturnDraftItem {
  order_item_id: number;
  product_name: string;
  price: string;
  returnable_qty: number;
  qty: string;
  condition: ReturnItemCondition;
  notes: string;
  /** Barang ini dipilih untuk diretur. */
  selected: boolean;
}

/** State formulir retur (direset saat toko berganti). */
interface ReturnFormState {
  invoice: InvoiceLookup | null;
  draft: ReturnDraftItem[];
  reason: string;
  notes: string;
  lastCreated: SalesReturn | null;
  detail: SalesReturn | null;
}

const emptyFormState = (): ReturnFormState => ({
  invoice: null,
  draft: [],
  reason: "",
  notes: "",
  lastCreated: null,
  detail: null,
});

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { message?: string } })?.data?.message ?? fallback;

/** Susun baris formulir retur dari hasil pencarian invoice. */
const buildDraft = (data: InvoiceLookup): ReturnDraftItem[] =>
  data.items.map((item) => ({
    order_item_id: item.order_item_id,
    product_name: item.product_name,
    price: item.price,
    returnable_qty: item.returnable_qty,
    qty: item.returnable_qty > 0 ? "1" : "0",
    condition: "RESTOCK",
    notes: "",
    selected: false,
  }));

export function useReturn() {
  // ===== Tab =====
  const [tab, setTab] = useState<"create" | "history" | "audit">("create");

  // ===== Pencarian invoice =====
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [formError, setFormError] = useState("");

  // ===== Formulir retur =====
  const [formState, setFormState] = useState<ReturnFormState>(emptyFormState);

  // ===== Riwayat =====
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ReturnStatus | "">("");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // ===== Modal persetujuan =====
  const [approveTarget, setApproveTarget] = useState<SalesReturn | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundMethod, setRefundMethod] = useState("");
  const [approveNotes, setApproveNotes] = useState("");
  const [approveError, setApproveError] = useState("");

  const [rejectTarget, setRejectTarget] = useState<SalesReturn | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const { storeId } = useStoreId();

  // Reset formulir ketika toko berganti (tanpa memanggil setState di effect).
  const staleStore =
    formState.invoice !== null &&
    storeId !== null &&
    formState.invoice.order.store_id !== storeId;

  if (staleStore) {
    setFormState(emptyFormState());
    setPage(1);
  }

  const form = staleStore ? emptyFormState() : formState;

  const setForm = (patch: Partial<ReturnFormState>) =>
    setFormState((prev) => ({ ...prev, ...patch }));

  // ===== API =====
  const [lookupInvoice, { isFetching: lookingUp }] = useLazyLookupInvoiceQuery();
  const [createReturn, { isLoading: creating }] = useCreateReturnMutation();
  const [approveReturn, { isLoading: approving }] =
    useApproveReturnMutation();
  const [rejectReturn, { isLoading: rejecting }] = useRejectReturnMutation();

  const historyQuery = useGetReturnsQuery(
    {
      page,
      page_size: PAGE_SIZE,
      ...(storeId !== null ? { store_id: storeId } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
      order_by: "created_at",
      order_direction: "desc",
    },
    { skip: tab === "create" }
  );

  const auditQuery = useGetAuditLogsQuery(
    {
      page: 1,
      page_size: 50,
      module: "RETURN",
      ...(storeId !== null ? { store_id: storeId } : {}),
    },
    { skip: tab !== "audit" }
  );

  const history = historyQuery.data?.data ?? [];
  const pagination = historyQuery.data?.pagination;
  const totalItems = pagination?.total_items ?? 0;
  const totalPages = Math.max(1, pagination?.total_pages ?? 1);
  const currentPage = pagination?.current_page ?? page;
  const from = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, totalItems);

  const draftSelected = form.draft.filter((item) => item.selected);
  const draftTotal = useMemo(
    () =>
      draftSelected.reduce(
        (sum, item) => sum + Number(item.price || 0) * (Number(item.qty) || 0),
        0
      ),
    [draftSelected]
  );

  // ===== Handlers =====

  const doLookup = async (ev?: FormEvent<HTMLFormElement>) => {
    ev?.preventDefault();
    setLookupError("");
    setFormError("");

    const number = invoiceNumber.trim();
    if (!number) {
      setLookupError("Masukkan nomor invoice terlebih dahulu.");
      return;
    }

    try {
      const res = await lookupInvoice(number).unwrap();
      setForm({
        invoice: res.data,
        draft: buildDraft(res.data),
        reason: "",
        notes: "",
        lastCreated: null,
        detail: null,
      });
    } catch (err) {
      setForm({
        ...emptyFormState(),
        detail: form.detail,
      });
      setLookupError(errorMessage(err, "Invoice tidak ditemukan."));
    }
  };

  const updateDraft = (orderItemId: number, patch: Partial<ReturnDraftItem>) =>
    setForm({
      draft: form.draft.map((item) =>
        item.order_item_id === orderItemId ? { ...item, ...patch } : item
      ),
    });

  const toggleDraft = (orderItemId: number) =>
    setForm({
      draft: form.draft.map((item) =>
        item.order_item_id === orderItemId
          ? { ...item, selected: !item.selected }
          : item
      ),
    });

  const handleCreate = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError("");

    const invoice = form.invoice;
    if (!invoice) {
      setFormError("Cari invoice terlebih dahulu.");
      return;
    }

    if (!form.reason.trim()) {
      setFormError("Alasan retur wajib diisi.");
      return;
    }

    if (draftSelected.length === 0) {
      setFormError("Pilih minimal satu barang yang akan diretur.");
      return;
    }

    const items: CreateReturnItemDto[] = [];
    for (const item of draftSelected) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1) {
        setFormError(`Qty "${item.product_name}" harus bilangan bulat ≥ 1.`);
        return;
      }
      if (qty > item.returnable_qty) {
        setFormError(
          `Qty "${item.product_name}" melebihi sisa yang bisa diretur (${item.returnable_qty}).`
        );
        return;
      }
      items.push({
        order_item_id: item.order_item_id,
        qty,
        condition: item.condition,
        notes: item.notes.trim() || null,
      });
    }

    try {
      const res = await createReturn({
        invoice_number: invoice.order.order_number,
        reason: form.reason.trim(),
        notes: form.notes.trim() || null,
        items,
      }).unwrap();

      // Segarkan sisa qty invoice setelah pengajuan dibuat.
      const refreshed = await lookupInvoice(invoice.order.order_number).unwrap();
      setForm({
        invoice: refreshed.data,
        draft: buildDraft(refreshed.data),
        reason: "",
        notes: "",
        lastCreated: res.data ?? null,
        detail: null,
      });
    } catch (err) {
      setFormError(errorMessage(err, "Gagal membuat pengajuan retur."));
    }
  };

  const resetCreateForm = () => {
    setInvoiceNumber("");
    setLookupError("");
    setFormError("");
    setForm(emptyFormState());
  };

  // ===== Modal persetujuan =====
  const openApprove = (ret: SalesReturn) => {
    setApproveTarget(ret);
    setRefundAmount(String(Number(ret.total_amount)));
    setRefundMethod(ret.refund_method_id ?? "");
    setApproveNotes("");
    setApproveError("");
  };

  const closeApprove = () => {
    setApproveTarget(null);
    setApproveError("");
  };

  const handleApprove = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setApproveError("");

    if (!approveTarget) return;

    const amount = Number(refundAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      setApproveError("Nominal refund tidak boleh negatif.");
      return;
    }

    if (amount > Number(approveTarget.total_amount)) {
      setApproveError(
        `Nominal refund tidak boleh melebihi nilai retur (${approveTarget.total_amount}).`
      );
      return;
    }

    try {
      await approveReturn({
        id: approveTarget.id,
        data: {
          refund_amount: String(amount),
          refund_method_id: refundMethod.trim() || null,
          notes: approveNotes.trim() || null,
        },
      }).unwrap();
      closeApprove();
      historyQuery.refetch();
    } catch (err) {
      setApproveError(errorMessage(err, "Gagal menyetujui retur."));
    }
  };

  const openReject = (ret: SalesReturn) => {
    setRejectTarget(ret);
    setRejectionReason("");
    setRejectError("");
  };

  const closeReject = () => {
    setRejectTarget(null);
    setRejectError("");
  };

  const handleReject = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setRejectError("");

    if (!rejectTarget) return;

    if (!rejectionReason.trim()) {
      setRejectError("Alasan penolakan wajib diisi.");
      return;
    }

    try {
      await rejectReturn({
        id: rejectTarget.id,
        data: { rejection_reason: rejectionReason.trim() },
      }).unwrap();
      closeReject();
      historyQuery.refetch();
    } catch (err) {
      setRejectError(errorMessage(err, "Gagal menolak retur."));
    }
  };

  const resetFilters = () => {
    setStatusFilter("");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const goToPage = (n: number) => {
    if (n >= 1 && n <= totalPages) setPage(n);
  };

  return {
    // tab
    tab,
    setTab,
    // invoice lookup
    invoiceNumber,
    setInvoiceNumber,
    lookupError,
    invoice: form.invoice,
    lookingUp,
    doLookup,
    // formulir retur
    draft: form.draft,
    draftSelected,
    draftTotal,
    reason: form.reason,
    setReason: (value: string) => setForm({ reason: value }),
    formNotes: form.notes,
    setFormNotes: (value: string) => setForm({ notes: value }),
    formError,
    creating,
    lastCreated: form.lastCreated,
    conditions: RETURN_ITEM_CONDITIONS,
    updateDraft,
    toggleDraft,
    handleCreate,
    resetCreateForm,
    // riwayat
    history,
    historyLoading: historyQuery.isLoading,
    historyFetching: historyQuery.isFetching,
    historyError: historyQuery.isError,
    totalItems,
    totalPages,
    currentPage,
    from,
    to,
    page,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    goToPage,
    resetFilters,
    refetchHistory: historyQuery.refetch,
    detail: form.detail,
    setDetail: (value: SalesReturn | null) => setForm({ detail: value }),
    // audit
    auditLogs: auditQuery.data?.data ?? [],
    auditLoading: auditQuery.isLoading,
    // approve / reject
    approveTarget,
    refundAmount,
    setRefundAmount,
    refundMethod,
    setRefundMethod,
    approveNotes,
    setApproveNotes,
    approveError,
    approving,
    openApprove,
    closeApprove,
    handleApprove,
    rejectTarget,
    rejectionReason,
    setRejectionReason,
    rejectError,
    rejecting,
    openReject,
    closeReject,
    handleReject,
  };
}
