import { useMemo, useState, type FormEvent } from "react";
import {
  BadgePercent,
  CheckCircle2,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  useCreateDiscountMutation,
  useDeleteDiscountMutation,
  useGetDiscountsQuery,
  useUpdateDiscountActiveMutation,
  useUpdateDiscountMutation,
} from "../../features/discount/discountApi";
import { useGetProductsQuery } from "../../features/product/productApi";
import { useGetCategoriesQuery } from "../../features/category/categoryApi";
import {
  discountValueLabel,
  SCOPE_LABEL,
  type Discount,
  type DiscountGroup,
  type DiscountScope,
  type DiscountType,
} from "../../types/dto_discount";
import { confirmDialog } from "../../utils/confirm";
import { notify } from "../../utils/notification";

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

interface Draft {
  name: string;
  scope: DiscountScope;
  product_id: string;
  groups: DiscountGroup[];
  discount_type: DiscountType;
  value: string;
  min_purchase: string;
  max_discount: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

const emptyDraft: Draft = {
  name: "",
  scope: "ORDER",
  product_id: "",
  groups: [],
  discount_type: "PERCENTAGE",
  value: "",
  min_purchase: "0",
  max_discount: "",
  start_date: "",
  end_date: "",
  is_active: true,
};

const pad = (n: number) => String(n).padStart(2, "0");

// RFC3339 -> nilai untuk <input type="datetime-local"> (waktu lokal).
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

// Nilai <input type="datetime-local"> -> RFC3339 untuk backend.
const toIso = (value: string): string | null =>
  value ? new Date(value).toISOString() : null;

const toDraft = (rule: Discount): Draft => ({
  name: rule.name,
  scope: rule.scope ?? "ORDER",
  product_id: rule.product_id != null ? String(rule.product_id) : "",
  groups: rule.groups ?? [],
  discount_type:
    rule.discount_type.toUpperCase() === "PERCENTAGE" ? "PERCENTAGE" : "FIXED",
  value: String(rule.value ?? ""),
  min_purchase: String(rule.min_purchase ?? "0"),
  max_discount: rule.max_discount != null ? String(rule.max_discount) : "",
  start_date: toLocalInput(rule.start_date),
  end_date: toLocalInput(rule.end_date),
  is_active: rule.is_active,
});

const rupiah = (value: string | number | null | undefined) =>
  `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`;

const formatPeriod = (rule: Discount): string => {
  if (!rule.start_date && !rule.end_date) return "Tanpa batas waktu";
  const fmt = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "…";
  return `${fmt(rule.start_date)} – ${fmt(rule.end_date)}`;
};

/** `true` bila tanggal berakhir diskon sudah lewat (otomatis nonaktif). */
const isExpired = (rule: Discount): boolean => {
  if (!rule.end_date) return false;
  const end = new Date(rule.end_date);
  return !Number.isNaN(end.getTime()) && end.getTime() < Date.now();
};

const errorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
};

// Ringkasan sasaran diskon untuk daftar.
const targetSummary = (rule: Discount): string => {
  const scope = rule.scope ?? "ORDER";
  if (scope === "PRODUCT") {
    return rule.product_id != null
      ? `Produk #${rule.product_id}`
      : "Produk (belum dipilih)";
  }
  if (scope === "GROUP") {
    const groups = rule.groups ?? [];
    const productCount = groups.reduce(
      (n, g) => n + g.items.filter((i) => i.item_type === "PRODUCT").length,
      0,
    );
    const categoryCount = groups.reduce(
      (n, g) => n + g.items.filter((i) => i.item_type === "CATEGORY").length,
      0,
    );
    return `${groups.length} grup · ${productCount} produk · ${categoryCount} kategori`;
  }
  return "Semua produk (total belanja)";
};

// ===== Editor grup produk =====

function GroupEditor({
  groups,
  onChange,
}: {
  groups: DiscountGroup[];
  onChange: (next: DiscountGroup[]) => void;
}) {
  const { data: productData, isLoading: productsLoading } = useGetProductsQuery({
    page: 1,
    page_size: 500,
    order_by: "name",
    order_direction: "asc",
  });
  const { data: categoryData, isLoading: categoriesLoading } = useGetCategoriesQuery({
    page: 1,
    page_size: 200,
    order_by: "category",
    order_direction: "asc",
  });

  const products = productData?.data ?? [];
  const categories = categoryData?.data ?? [];

  const updateGroup = (index: number, patch: Partial<DiscountGroup>) =>
    onChange(groups.map((g, i) => (i === index ? { ...g, ...patch } : g)));

  const removeGroup = (index: number) =>
    onChange(groups.filter((_, i) => i !== index));

  const addGroup = () =>
    onChange([
      ...groups,
      { name: `Grup ${groups.length + 1}`, items: [] },
    ]);

  const addProductItem = (index: number, productIdRaw: string) => {
    const productId = Number(productIdRaw);
    if (!Number.isFinite(productId) || productId <= 0) return;
    const group = groups[index];
    if (group.items.some((i) => i.item_type === "PRODUCT" && i.product_id === productId)) {
      return;
    }
    updateGroup(index, {
      items: [
        ...group.items,
        { item_type: "PRODUCT", product_id: productId, category_id: null },
      ],
    });
  };

  const addCategoryItem = (index: number, categoryIdRaw: string) => {
    const categoryId = Number(categoryIdRaw);
    if (!Number.isFinite(categoryId) || categoryId <= 0) return;
    const group = groups[index];
    if (
      group.items.some((i) => i.item_type === "CATEGORY" && i.category_id === categoryId)
    ) {
      return;
    }
    updateGroup(index, {
      items: [
        ...group.items,
        { item_type: "CATEGORY", product_id: null, category_id: categoryId },
      ],
    });
  };

  const removeItem = (groupIndex: number, itemIndex: number) => {
    const group = groups[groupIndex];
    updateGroup(groupIndex, {
      items: group.items.filter((_, i) => i !== itemIndex),
    });
  };

  const productName = (id: number) =>
    products.find((p) => p.id === id)?.name ?? `Produk #${id}`;
  const categoryName = (id: number) =>
    categories.find((c) => c.id === id)?.category ?? `Kategori #${id}`;

  return (
    <div className="space-y-3">
      {groups.map((group, gi) => (
        <div key={gi} className="rounded-xl border border-gray-200 p-3">
          <div className="mb-2 flex items-center gap-2">
            <input
              type="text"
              value={group.name}
              onChange={(e) => updateGroup(gi, { name: e.target.value })}
              placeholder="Nama grup"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
            <button
              type="button"
              onClick={() => removeGroup(gi)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
              aria-label="Hapus grup"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {group.items.length > 0 && (
            <ul className="mb-2 space-y-1">
              {group.items.map((item, ii) => (
                <li
                  key={ii}
                  className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-1.5 text-xs"
                >
                  <span className="min-w-0 truncate">
                    <span className="mr-1 rounded bg-blue-100 px-1.5 py-0.5 font-semibold text-blue-600">
                      {item.item_type === "PRODUCT" ? "Produk" : "Kategori"}
                    </span>
                    {item.item_type === "PRODUCT"
                      ? productName(item.product_id ?? 0)
                      : categoryName(item.category_id ?? 0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(gi, ii)}
                    className="text-gray-400 transition hover:text-red-500"
                    aria-label="Hapus item"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value=""
              disabled={productsLoading}
              onChange={(e) => {
                addProductItem(gi, e.target.value);
                e.currentTarget.value = "";
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">+ Tambah produk…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value=""
              disabled={categoriesLoading}
              onChange={(e) => {
                addCategoryItem(gi, e.target.value);
                e.currentTarget.value = "";
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">+ Tambah kategori…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.category}
                </option>
              ))}
            </select>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addGroup}
        className="flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-blue-400 hover:text-blue-600"
      >
        <Plus className="h-3.5 w-3.5" />
        Tambah grup produk
      </button>
    </div>
  );
}

// ===== Form tambah / ubah =====

function DiscountForm({
  storeId,
  editing,
  onClose,
}: {
  storeId: number;
  editing: Discount | null;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    editing ? toDraft(editing) : emptyDraft,
  );
  const [error, setError] = useState("");

  const [create, createState] = useCreateDiscountMutation();
  const [update, updateState] = useUpdateDiscountMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  // Daftar produk untuk pemilih `scope = "PRODUCT"`.
  const { data: productData, isLoading: productsLoading } = useGetProductsQuery(
    { page: 1, page_size: 500, order_by: "name", order_direction: "asc" },
    { skip: draft.scope !== "PRODUCT" },
  );
  const products = useMemo(() => productData?.data ?? [], [productData]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const value = Number(draft.value);
    if (!draft.name.trim()) {
      setError("Nama diskon wajib diisi.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError("Nilai diskon harus lebih dari 0.");
      return;
    }
    if (draft.discount_type === "PERCENTAGE" && value > 100) {
      setError("Diskon persen tidak boleh lebih dari 100.");
      return;
    }
    if (
      draft.start_date &&
      draft.end_date &&
      new Date(draft.end_date) < new Date(draft.start_date)
    ) {
      setError("Tanggal berakhir harus setelah tanggal mulai.");
      return;
    }
    if (draft.scope === "PRODUCT" && !draft.product_id) {
      setError("Pilih produk sasaran diskon.");
      return;
    }
    if (draft.scope === "GROUP") {
      if (draft.groups.length === 0) {
        setError("Tambahkan minimal satu grup produk.");
        return;
      }
      if (draft.groups.some((g) => g.items.length === 0)) {
        setError("Setiap grup harus berisi minimal satu produk atau kategori.");
        return;
      }
    }

    const scope: DiscountScope = draft.scope;
    const payload = {
      name: draft.name.trim(),
      scope,
      product_id:
        scope === "PRODUCT" && draft.product_id
          ? Number(draft.product_id)
          : null,
      groups:
        scope === "GROUP"
          ? draft.groups.map((g) => ({
              name: g.name.trim() || "Grup",
              items: g.items,
            }))
          : [],
      discount_type: draft.discount_type,
      value: String(value),
      min_purchase: String(Number(draft.min_purchase) || 0),
      max_discount:
        draft.discount_type === "PERCENTAGE" && draft.max_discount.trim()
          ? String(Number(draft.max_discount) || 0)
          : null,
      start_date: toIso(draft.start_date),
      end_date: toIso(draft.end_date),
      is_active: draft.is_active,
    };

    try {
      if (editing) {
        await update({ id: editing.id, data: payload }).unwrap();
        notify.success("Diskon diperbarui.");
      } else {
        await create({ store_id: storeId, ...payload }).unwrap();
        notify.success("Diskon ditambahkan.");
      }
      onClose();
    } catch (err) {
      setError(errorMessage(err, "Gagal menyimpan diskon."));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">
              {editing ? "Ubah Diskon" : "Tambah Diskon"}
            </h3>
            <p className="text-xs text-gray-500">
              Aturan hanya berlaku untuk toko ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="discountName" className="mb-1 block text-sm font-medium text-gray-700">
              Nama Diskon
            </label>
            <input
              id="discountName"
              type="text"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="mis. Promo Jumat Berkah"
              className={inputClass}
            />
          </div>

          {/* Cakupan diskon: total belanja, per produk, atau grup produk. */}
          <div>
            <p className="mb-1 text-sm font-medium text-gray-700">Berlaku Untuk</p>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
              {(["ORDER", "PRODUCT", "GROUP"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set("scope", key)}
                  className={
                    draft.scope === key
                      ? "rounded-lg bg-white py-2 text-xs font-semibold text-blue-600 shadow-sm"
                      : "rounded-lg py-2 text-xs font-medium text-gray-500 transition hover:text-gray-800"
                  }
                >
                  {SCOPE_LABEL[key]}
                </button>
              ))}
            </div>
          </div>

          {draft.scope === "PRODUCT" && (
            <div>
              <label htmlFor="discountProduct" className="mb-1 block text-sm font-medium text-gray-700">
                Produk sasaran
              </label>
              <select
                id="discountProduct"
                value={draft.product_id}
                onChange={(e) => set("product_id", e.target.value)}
                disabled={productsLoading}
                className={inputClass}
              >
                <option value="">Pilih produk…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {draft.scope === "GROUP" && (
            <div>
              <p className="mb-1 block text-sm font-medium text-gray-700">
                Grup produk
                <span className="ml-1 font-normal text-gray-400">
                  — kategori otomatis mencakup subkategorinya
                </span>
              </p>
              <GroupEditor
                groups={draft.groups}
                onChange={(next) => set("groups", next)}
              />
            </div>
          )}

          <div>
            <p className="mb-1 text-sm font-medium text-gray-700">Tipe Diskon</p>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
              {(
                [
                  { key: "PERCENTAGE", label: "Persen (%)" },
                  { key: "FIXED", label: "Nominal (Rp)" },
                ] as const
              ).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set("discount_type", key)}
                  className={
                    draft.discount_type === key
                      ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                      : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="discountValue" className="mb-1 block text-sm font-medium text-gray-700">
                {draft.discount_type === "PERCENTAGE" ? "Persen (%)" : "Nominal (Rp)"}
              </label>
              <input
                id="discountValue"
                type="number"
                min={0}
                step="0.01"
                value={draft.value}
                onChange={(e) => set("value", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="minPurchase" className="mb-1 block text-sm font-medium text-gray-700">
                Min. Belanja (Rp)
              </label>
              <input
                id="minPurchase"
                type="number"
                min={0}
                step="1"
                value={draft.min_purchase}
                onChange={(e) => set("min_purchase", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {draft.discount_type === "PERCENTAGE" && (
            <div>
              <label htmlFor="maxDiscount" className="mb-1 block text-sm font-medium text-gray-700">
                Maks. Potongan (Rp) <span className="text-gray-400">— opsional</span>
              </label>
              <input
                id="maxDiscount"
                type="number"
                min={0}
                step="1"
                value={draft.max_discount}
                onChange={(e) => set("max_discount", e.target.value)}
                placeholder="Tanpa batas"
                className={inputClass}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="startDate" className="mb-1 block text-sm font-medium text-gray-700">
                Mulai <span className="text-gray-400">— opsional</span>
              </label>
              <input
                id="startDate"
                type="datetime-local"
                value={draft.start_date}
                onChange={(e) => set("start_date", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="endDate" className="mb-1 block text-sm font-medium text-gray-700">
                Berakhir <span className="text-gray-400">— opsional</span>
              </label>
              <input
                id="endDate"
                type="datetime-local"
                value={draft.end_date}
                onChange={(e) => set("end_date", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-300"
            />
            <span className="text-sm text-gray-700">Aktifkan diskon ini</span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="h-11 rounded-xl border border-gray-300 px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Simpan Diskon"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ===== Daftar diskon toko =====

export default function DiscountPanel({ storeId }: { storeId: number | null }) {
  const { data, isLoading, isError, refetch } = useGetDiscountsQuery(
    {
      store_id: storeId ?? undefined,
      page_size: 100,
      order_by: "created_at",
      order_direction: "desc",
    },
    { skip: storeId === null },
  );

  const rules = data?.data ?? [];
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Discount | null>(null);
  const [error, setError] = useState("");

  const [updateActive, activeState] = useUpdateDiscountActiveMutation();
  const [remove, removeState] = useDeleteDiscountMutation();
  const pendingActiveId = activeState.originalArgs?.id ?? null;

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (rule: Discount) => {
    setEditing(rule);
    setShowForm(true);
  };

  const handleToggle = async (rule: Discount, next: boolean) => {
    setError("");
    try {
      await updateActive({ id: rule.id, is_active: next }).unwrap();
      notify.success(next ? "Diskon diaktifkan." : "Diskon dinonaktifkan.");
    } catch (err) {
      setError(errorMessage(err, "Gagal memperbarui status diskon."));
    }
  };

  const handleDelete = async (rule: Discount) => {
    const confirmed = await confirmDialog({
      title: "Hapus diskon",
      message: `Hapus diskon "${rule.name}"?`,
      confirmText: "Hapus",
      variant: "danger",
    });
    if (!confirmed) return;
    setError("");
    try {
      await remove(rule.id).unwrap();
      notify.success("Diskon dihapus.");
    } catch (err) {
      setError(errorMessage(err, "Gagal menghapus diskon."));
      notify.error(errorMessage(err, "Gagal menghapus diskon."));
    }
  };

  if (storeId === null) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
        Pilih toko di header terlebih dahulu untuk mengatur diskon.
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold leading-tight text-gray-800">Diskon</h2>
          <p className="text-sm text-gray-500">
            Aturan diskon khusus toko ini terhadap total belanja, produk, atau grup produk.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600"
        >
          <Plus className="h-4 w-4" />
          Tambah Diskon
        </button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {isLoading && rules.length === 0 && (
        <p className="text-sm text-gray-400">Memuat diskon...</p>
      )}

      {isError && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
          Gagal memuat diskon.{" "}
          <button type="button" onClick={() => refetch()} className="underline">
            Coba lagi
          </button>
        </p>
      )}

      {!isLoading && !isError && rules.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center">
          <Tag className="mx-auto mb-2 h-8 w-8 text-gray-300" />
          <p className="text-sm font-medium text-gray-600">Belum ada diskon</p>
          <p className="mt-1 text-xs text-gray-400">
            Tambahkan aturan diskon agar bisa dipakai di kasir.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {rules.map((rule) => {
          const expired = isExpired(rule);
          const active = rule.is_active && !expired;
          const isPercent = rule.discount_type.toUpperCase() === "PERCENTAGE";
          const scope = rule.scope ?? "ORDER";
          const busy =
            (pendingActiveId === rule.id && activeState.isLoading) ||
            (removeState.isLoading && removeState.originalArgs === rule.id);

          return (
            <div
              key={rule.id}
              className={
                active
                  ? "rounded-2xl border border-gray-100 p-4"
                  : "rounded-2xl border border-gray-100 bg-gray-50/60 p-4"
              }
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
                    {isPercent ? (
                      <BadgePercent className="h-5 w-5" />
                    ) : (
                      <Tag className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-800">{rule.name}</p>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600">
                        {SCOPE_LABEL[scope]}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-600">
                        {discountValueLabel(rule)}
                      </span>
                      <span
                        className={
                          active
                            ? "rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600"
                            : expired
                              ? "rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-600"
                              : "rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-500"
                        }
                      >
                        {expired ? "Berakhir" : active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      {targetSummary(rule)}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Min. belanja {rupiah(rule.min_purchase)} · {formatPeriod(rule)}
                    </p>
                  </div>
                </div>

                <div className={busy ? "flex items-center gap-2 opacity-50" : "flex items-center gap-2"}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEdit(rule)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                    aria-label={`Ubah ${rule.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(rule)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    aria-label={`Hapus ${rule.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={`Aktifkan ${rule.name}`}
                    disabled={busy || expired}
                    title={
                      expired
                        ? "Diskon sudah berakhir dan otomatis nonaktif"
                        : undefined
                    }
                    onClick={() => handleToggle(rule, !active)}
                    className={
                      active
                        ? "relative h-6 w-11 shrink-0 rounded-full bg-blue-600 transition disabled:opacity-50"
                        : "relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition disabled:opacity-50"
                    }
                  >
                    <span
                      className={
                        active
                          ? "absolute left-0.5 top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white shadow transition"
                          : "absolute left-0.5 top-0.5 h-5 w-5 translate-x-0 rounded-full bg-white shadow transition"
                      }
                    />
                  </button>
                </div>
              </div>

              {expired && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tanggal berakhir sudah lewat, diskon otomatis nonaktif.
                </p>
              )}

              {active && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {scope === "ORDER"
                    ? "Tersedia di kasir bila minimal belanja terpenuhi."
                    : "Tersedia di kasir bila produk terkait ada di keranjang."}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {showForm && (
        <DiscountForm
          storeId={storeId}
          editing={editing}
          onClose={() => setShowForm(false)}
        />
      )}
    </>
  );
}
