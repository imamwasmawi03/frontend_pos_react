import { Bell, History, Loader2, PackagePlus, Plus } from "lucide-react";
import type { StockCtx } from "./types";
import Field from "./Field";
import ProductSelect from "./ProductSelect";
import SideInfo from "./SideInfo";
import { inputClass, primaryBtn, textareaClass } from "./styles";

export default function AddStockTab({ s }: { s: StockCtx }) {
  const { addForm, updateAddForm, handleAdd, adding, storeReady, productOptions } = s;

  return (
    <div className="grid gap-6 px-6 pb-6 lg:grid-cols-[1fr_320px]">
      <form onSubmit={handleAdd} className="space-y-5">
        <Field id="add_product" label="Produk">
          <ProductSelect
            id="add_product"
            value={addForm.product_id}
            onChange={(v) => updateAddForm({ product_id: v })}
            options={productOptions}
            disabled={!storeReady}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="add_qty" label="Jumlah Masuk">
            <div className="relative">
              <PackagePlus className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="add_qty"
                type="number"
                min={1}
                required
                value={addForm.quantity}
                onChange={(e) => updateAddForm({ quantity: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </Field>

          <Field
            id="add_min"
            label="Stok Minimum"
            hint="Hanya dipakai jika produk baru di toko ini"
          >
            <div className="relative">
              <Bell className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="add_min"
                type="number"
                min={0}
                value={addForm.min_stock}
                onChange={(e) => updateAddForm({ min_stock: e.target.value })}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </Field>
        </div>

        <Field id="add_ref" label="No. Referensi (opsional)">
          <div className="relative">
            <History className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="add_ref"
              type="number"
              min={0}
              value={addForm.reference_id}
              onChange={(e) => updateAddForm({ reference_id: e.target.value })}
              placeholder="ID pembelian"
              className={inputClass}
            />
          </div>
        </Field>

        <Field id="add_notes" label="Catatan">
          <textarea
            id="add_notes"
            rows={3}
            value={addForm.notes}
            onChange={(e) => updateAddForm({ notes: e.target.value })}
            placeholder="Contoh: Restock dari supplier"
            className={textareaClass}
          />
        </Field>

        <button type="submit" disabled={adding || !storeReady} className={primaryBtn}>
          {adding ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
          {adding ? "Menyimpan..." : "Tambah Stok"}
        </button>
      </form>

      <SideInfo title="Cara kerja">
        <p>Jika produk belum terdaftar di toko ini, produk otomatis di-assign dan baris stok baru dibuat (stok awal).</p>
        <p>Jika sudah ada, jumlah masuk ditambahkan ke stok saat ini.</p>
        <p>Setiap penambahan otomatis tercatat di riwayat movement.</p>
      </SideInfo>
    </div>
  );
}