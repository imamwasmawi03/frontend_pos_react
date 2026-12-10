import { useMemo, useState } from "react";
import { Barcode as BarcodeIcon, Loader2, Printer, X } from "lucide-react";
import type { Product as ProductData } from "../../types/dto_product";
import Barcode from "./Barcode";
import {
  BARCODE_LABEL_SIZES,
  printBarcodeLabels,
  type BarcodeLabelSize,
} from "../../utils/barcodePrint";

interface BarcodePrintModalProps {
  products: ProductData[];
  onClose: () => void;
}

const rupiah = (value: number | string) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

/** Nilai barcode: barcode produk, fallback SKU, lalu id. */
function barcodeValue(product: ProductData): string {
  return (product.barcode || product.sku || String(product.id)).trim();
}

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

/**
 * Modal cetak barcode produk.
 *
 * Mendukung cetak satu produk (aksi per baris) maupun banyak produk sekaligus
 * (tombol "Cetak Barcode" di toolbar). Label dirender di jendela cetak
 * terpisah agar layout aplikasi tidak ikut tercetak.
 */
export default function BarcodePrintModal({
  products,
  onClose,
}: BarcodePrintModalProps) {
  const [copies, setCopies] = useState(1);
  const [size, setSize] = useState<BarcodeLabelSize>("40x30");
  const [showName, setShowName] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const preview = products[0];

  const missingBarcode = useMemo(
    () => products.filter((product) => !product.barcode.trim()).length,
    [products],
  );

  const totalLabels = Math.min(100, Math.max(1, Math.trunc(copies) || 1)) * products.length;

  function handlePrint() {
    setError(null);
    const ok = printBarcodeLabels(
      products.map((product) => ({
        name: product.name,
        code: barcodeValue(product),
        price: rupiah(product.selling_price),
      })),
      { copies, size, showName, showPrice },
    );

    if (!ok) {
      setError(
        "Jendela cetak diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.",
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-200">
              <BarcodeIcon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-semibold leading-tight text-gray-800">
                Cetak Barcode
              </h3>
              <p className="text-sm text-gray-500">
                {products.length} produk · {totalLabels} label
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 pb-2">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {missingBarcode > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              {missingBarcode} produk belum punya barcode. SKU akan dipakai
              sebagai gantinya.
            </div>
          )}

          {/* Pratinjau label */}
          {preview && (
            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Pratinjau
              </p>
              <div className="mx-auto flex w-48 flex-col items-center gap-1.5 rounded-xl border border-dashed border-gray-300 bg-white px-3 py-3">
                {showName && (
                  <p className="line-clamp-2 text-center text-xs font-bold leading-tight text-gray-800">
                    {preview.name}
                  </p>
                )}
                <Barcode value={barcodeValue(preview)} height="2.5rem" className="w-full" />
                <p className="break-all text-center font-mono text-[10px] tracking-wide text-gray-600">
                  {barcodeValue(preview)}
                </p>
                {showPrice && (
                  <p className="text-xs font-semibold text-gray-800">
                    {rupiah(preview.selling_price)}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="barcode-copies"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Salinan / Produk
              </label>
              <input
                id="barcode-copies"
                type="number"
                min={1}
                max={100}
                step={1}
                value={copies}
                onChange={(event) => setCopies(Number(event.target.value))}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="barcode-size"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Ukuran Label
              </label>
              <select
                id="barcode-size"
                value={size}
                onChange={(event) => setSize(event.target.value as BarcodeLabelSize)}
                className={`${inputClass} appearance-none`}
              >
                {Object.entries(BARCODE_LABEL_SIZES).map(([key, dimension]) => (
                  <option key={key} value={key}>
                    {dimension.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 transition hover:bg-gray-50">
              <input
                type="checkbox"
                checked={showName}
                onChange={(event) => setShowName(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Tampilkan nama produk
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 transition hover:bg-gray-50">
              <input
                type="checkbox"
                checked={showPrice}
                onChange={(event) => setShowPrice(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Tampilkan harga jual
              </span>
            </label>
          </div>

          <p className="text-xs text-gray-400">
            Code 128B. Gunakan pengaturan kertas sesuai ukuran label pada dialog
            cetak. Maksimal 100 salinan per produk.
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 p-6">
          <button
            type="button"
            onClick={onClose}
            className="h-12 flex-1 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:from-blue-700 hover:to-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            {products.length === 0 ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Printer className="h-5 w-5" />
            )}
            Cetak Barcode
          </button>
        </div>
      </div>
    </div>
  );
}
