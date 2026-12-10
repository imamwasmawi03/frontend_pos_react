import type { FormEvent } from "react";
import {
  ArrowRightLeft,
  Plus,
  Trash2,
  Loader2,
  PackagePlus,
  AlertCircle,
} from "lucide-react";
import type { StockTransferCtx } from "../../hooks/stock_transfer_hook";
import { primaryBtn } from "../stock/styles";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";
const controlClass =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-50 disabled:text-gray-400";

export default function CreateTransferTab({ s }: { s: StockTransferCtx }) {
  const {
    form,
    patch,
    patchItem,
    addItem,
    removeItem,
    submitCreate,
    creating,
    storeOptions,
    storeLoading,
    productOptions,
    productLoading,
  } = s;

  const handleSubmit = (e: FormEvent) => submitCreate(e);

  const fromReady = form.from_store_id !== "";

  return (
    <form onSubmit={handleSubmit} className="p-6">
      <div className="mb-5 flex items-start gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
        <ArrowRightLeft className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          Dokumen baru dibuat dengan status{" "}
          <span className="font-semibold">Menunggu Dikirim</span>. Stok baru
          berkurang saat Anda menekan <span className="font-semibold">Kirim</span>{" "}
          pada daftar dokumen, dan bertambah di toko tujuan saat{" "}
          <span className="font-semibold">Diterima</span>.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="from-store">
            Toko Asal
          </label>
          <select
            id="from-store"
            className={controlClass}
            value={form.from_store_id}
            disabled={storeLoading}
            onChange={(e) => {
              // Ganti toko asal berarti daftar produk lama tidak berlaku.
              patch({
                from_store_id: e.target.value,
                items: [{ product_id: "", quantity: "" }],
              });
            }}
          >
            <option value="">Pilih toko asal</option>
            {storeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="to-store">
            Toko Tujuan
          </label>
          <select
            id="to-store"
            className={controlClass}
            value={form.to_store_id}
            disabled={storeLoading}
            onChange={(e) => patch({ to_store_id: e.target.value })}
          >
            <option value="">Pilih toko tujuan</option>
            {storeOptions
              .filter((o) => String(o.value) !== form.from_store_id)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-800">Daftar Produk</p>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
            disabled={!fromReady}
          >
            <Plus className="h-4 w-4" />
            Tambah Baris
          </button>
        </div>

        {!fromReady ? (
          <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
            Pilih toko asal terlebih dahulu untuk memuat daftar produk.
          </p>
        ) : (
          <div className="space-y-2">
            {form.items.map((item, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="flex-1">
                  <select
                    className={controlClass}
                    value={item.product_id}
                    disabled={productLoading}
                    onChange={(e) =>
                      patchItem(index, { product_id: e.target.value })
                    }
                  >
                    <option value="">
                      {productLoading ? "Memuat produk..." : "Pilih produk"}
                    </option>
                    {productOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-28">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="Qty"
                    className={controlClass}
                    value={item.quantity}
                    onChange={(e) =>
                      patchItem(index, { quantity: e.target.value })
                    }
                  />
                </div>
                <button
                  type="button"
                  aria-label="Hapus baris"
                  onClick={() => removeItem(index)}
                  className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {fromReady && productOptions.length === 0 && !productLoading && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
            <AlertCircle className="h-4 w-4" />
            Toko asal belum memiliki produk.
          </p>
        )}
      </div>

      <div className="mt-5">
        <label className={labelClass} htmlFor="notes">
          Catatan <span className="font-normal text-gray-400">(opsional)</span>
        </label>
        <textarea
          id="notes"
          rows={3}
          className={`${controlClass} resize-none`}
          placeholder="Contoh: kiriman rutin mingguan"
          value={form.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </div>

      <div className="mt-6">
        <button type="submit" className={primaryBtn} disabled={creating}>
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PackagePlus className="h-4 w-4" />
          )}
          {creating ? "Menyimpan..." : "Buat Dokumen Transfer"}
        </button>
      </div>
    </form>
  );
}