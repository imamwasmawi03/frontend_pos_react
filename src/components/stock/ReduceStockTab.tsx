import { AlertTriangle, History, Loader2, PackageMinus } from "lucide-react";
import { REASONS } from "../../hooks/stock_hook";
import type { StockCtx } from "./types";
import Field from "./Field";
import ProductSelect from "./ProductSelect";
import SideInfo from "./SideInfo";
import { dangerBtn, inputClass, textareaClass } from "./styles";

export default function ReduceStockTab({ s }: { s: StockCtx }) {
  const {
    reduceForm,
    updateReduceForm,
    handleReduce,
    reducing,
    storeReady,
    stockProductOptions,
    reduceCurrent,
  } = s;

  return (
    <div className="grid gap-6 px-6 pb-6 lg:grid-cols-[1fr_320px]">
      <form onSubmit={handleReduce} className="space-y-5">
        <Field id="red_product" label="Produk">
          <ProductSelect
            id="red_product"
            value={reduceForm.product_id}
            onChange={(v) => updateReduceForm({ product_id: v })}
            options={stockProductOptions}
            disabled={!storeReady}
          />
        </Field>

        {reduceCurrent !== null && (
          <div className="rounded-2xl bg-gray-50 px-5 py-3 text-sm text-gray-600">
            Stok saat ini: <span className="font-bold text-gray-800">{reduceCurrent}</span>
          </div>
        )}

        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">Alasan</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 sm:grid-cols-4">
            {REASONS.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => updateReduceForm({ reason: r.value })}
                className={
                  reduceForm.reason === r.value
                    ? "rounded-lg bg-white py-2 text-sm font-semibold text-blue-600 shadow-sm"
                    : "rounded-lg py-2 text-sm font-medium text-gray-500 transition hover:text-gray-800"
                }
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="red_qty" label="Jumlah Keluar">
            <div className="relative">
              <PackageMinus className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="red_qty"
                type="number"
                min={1}
                required
                value={reduceForm.quantity}
                onChange={(e) => updateReduceForm({ quantity: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </Field>

          <Field id="red_ref" label="No. Referensi (opsional)">
            <div className="relative">
              <History className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="red_ref"
                type="number"
                min={0}
                value={reduceForm.reference_id}
                onChange={(e) => updateReduceForm({ reference_id: e.target.value })}
                placeholder="ID transaksi"
                className={inputClass}
              />
            </div>
          </Field>
        </div>

        <Field id="red_notes" label="Catatan">
          <textarea
            id="red_notes"
            rows={3}
            value={reduceForm.notes}
            onChange={(e) => updateReduceForm({ notes: e.target.value })}
            placeholder="Contoh: Gelas pecah saat dicuci"
            className={textareaClass}
          />
        </Field>

        <button type="submit" disabled={reducing || !storeReady} className={dangerBtn}>
          {reducing ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <PackageMinus className="h-5 w-5" />
          )}
          {reducing ? "Menyimpan..." : "Kurangi Stok"}
        </button>
      </form>

      <SideInfo title="Perhatikan">
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-amber-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Pengurangan ditolak jika stok tidak cukup.</p>
        </div>
        <p>Hanya produk yang sudah punya stok di toko ini yang muncul di daftar.</p>
        <p>Pilih alasan yang sesuai agar laporan kerugian akurat.</p>
      </SideInfo>
    </div>
  );
}