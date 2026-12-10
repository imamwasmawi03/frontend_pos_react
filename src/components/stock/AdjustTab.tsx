import { ClipboardCheck, History, Loader2 } from "lucide-react";
import type { StockCtx } from "./types";
import Field from "./Field";
import ProductSelect from "./ProductSelect";
import SideInfo from "./SideInfo";
import { inputClass, primaryBtn, textareaClass } from "./styles";

export default function AdjustTab({ s }: { s: StockCtx }) {
  const {
    adjustForm,
    updateAdjustForm,
    handleAdjust,
    adjusting,
    storeReady,
    stockProductOptions,
    adjustCurrent,
    adjustDiff: diff,
  } = s;

  return (
    <div className="grid gap-6 px-6 pb-6 lg:grid-cols-[1fr_320px]">
      <form onSubmit={handleAdjust} className="space-y-5">
        <Field id="adj_product" label="Produk">
          <ProductSelect
            id="adj_product"
            value={adjustForm.product_id}
            onChange={(v) => updateAdjustForm({ product_id: v })}
            options={stockProductOptions}
            disabled={!storeReady}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-500">Stok di sistem</p>
            <p className="mt-1 text-2xl font-bold text-gray-800">{adjustCurrent ?? "-"}</p>
          </div>

          <Field id="adj_new" label="Stok Fisik (hasil hitung)">
            <div className="relative">
              <ClipboardCheck className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="adj_new"
                type="number"
                min={0}
                required
                value={adjustForm.new_stock}
                onChange={(e) => updateAdjustForm({ new_stock: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </Field>
        </div>

        {/* Pratinjau selisih */}
        <div
          className={
            diff === null || diff === 0
              ? "flex items-center justify-between rounded-2xl bg-gray-50 px-5 py-4"
              : diff > 0
                ? "flex items-center justify-between rounded-2xl bg-blue-50 px-5 py-4"
                : "flex items-center justify-between rounded-2xl bg-red-50 px-5 py-4"
          }
        >
          <p className="text-sm font-medium text-gray-700">Selisih</p>
          <p
            className={
              diff === null || diff === 0
                ? "text-xl font-bold text-gray-500"
                : diff > 0
                  ? "text-xl font-bold text-blue-600"
                  : "text-xl font-bold text-red-600"
            }
          >
            {diff === null ? "-" : diff > 0 ? `+${diff}` : diff}
          </p>
        </div>

        <Field id="adj_ref" label="No. Referensi (opsional)">
          <div className="relative">
            <History className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="adj_ref"
              type="number"
              min={0}
              value={adjustForm.reference_id}
              onChange={(e) => updateAdjustForm({ reference_id: e.target.value })}
              placeholder="ID opname"
              className={inputClass}
            />
          </div>
        </Field>

        <Field id="adj_notes" label="Catatan">
          <textarea
            id="adj_notes"
            rows={3}
            value={adjustForm.notes}
            onChange={(e) => updateAdjustForm({ notes: e.target.value })}
            placeholder="Contoh: Stok opname akhir bulan"
            className={textareaClass}
          />
        </Field>

        <button type="submit" disabled={adjusting || !storeReady} className={primaryBtn}>
          {adjusting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ClipboardCheck className="h-5 w-5" />
          )}
          {adjusting ? "Menyimpan..." : "Simpan Penyesuaian"}
        </button>
      </form>

      <SideInfo title="Stok opname">
        <p>Masukkan jumlah barang hasil hitung fisik. Sistem menghitung selisihnya.</p>
        <p>Jika tidak ada selisih, tidak ada movement yang dicatat.</p>
        <p>Selisih positif menambah stok, negatif mengurangi.</p>
      </SideInfo>
    </div>
  );
}