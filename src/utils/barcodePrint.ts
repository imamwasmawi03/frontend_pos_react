import { barcodeSvgMarkup } from "./barcode";

export interface BarcodePrintItem {
  name: string;
  /** Nilai barcode (barcode produk, fallback SKU, lalu id). */
  code: string;
  /** Harga jual yang sudah diformat, mis. "Rp 25.000". */
  price?: string;
}

export type BarcodeLabelSize = "40x30" | "50x30" | "58x40" | "30x20";

export interface BarcodePrintOptions {
  /** Salinan per produk. */
  copies: number;
  size: BarcodeLabelSize;
  showName: boolean;
  showPrice: boolean;
}

interface LabelDimension {
  label: string;
  widthMm: number;
  heightMm: number;
  barcodeHeightMm: number;
}

export const BARCODE_LABEL_SIZES: Record<BarcodeLabelSize, LabelDimension> = {
  "40x30": { label: "40 × 30 mm", widthMm: 40, heightMm: 30, barcodeHeightMm: 10 },
  "50x30": { label: "50 × 30 mm", widthMm: 50, heightMm: 30, barcodeHeightMm: 11 },
  "58x40": { label: "58 × 40 mm (thermal)", widthMm: 58, heightMm: 40, barcodeHeightMm: 14 },
  "30x20": { label: "30 × 20 mm (kecil)", widthMm: 30, heightMm: 20, barcodeHeightMm: 7 },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildLabelHtml(item: BarcodePrintItem, options: BarcodePrintOptions): string {
  const dimension = BARCODE_LABEL_SIZES[options.size];
  const svg = barcodeSvgMarkup(item.code);

  const name =
    options.showName && item.name
      ? `<div class="name">${escapeHtml(item.name)}</div>`
      : "";
  const bars = svg
    ? `<div class="bc" style="height:${dimension.barcodeHeightMm}mm">${svg}</div>`
    : "";
  const price =
    options.showPrice && item.price
      ? `<div class="price">${escapeHtml(item.price)}</div>`
      : "";

  return (
    `<div class="label" style="width:${dimension.widthMm}mm;height:${dimension.heightMm}mm">` +
    name +
    bars +
    `<div class="code">${escapeHtml(item.code)}</div>` +
    price +
    `</div>`
  );
}

/**
 * Buka jendela cetak berisi label barcode untuk setiap produk.
 *
 * Menggunakan jendela terpisah agar gaya cetak tidak bertabrakan dengan layout
 * aplikasi. Mengembalikan `false` bila pop-up diblokir browser.
 */
export function printBarcodeLabels(
  items: BarcodePrintItem[],
  options: BarcodePrintOptions,
): boolean {
  if (items.length === 0) return false;

  const win = window.open("", "_blank", "width=960,height=720");
  if (!win) return false;

  const copies = Math.min(100, Math.max(1, Math.trunc(options.copies) || 1));
  const labels = items
    .flatMap((item) =>
      Array.from({ length: copies }, () => buildLabelHtml(item, options)),
    )
    .join("");

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Cetak Barcode Produk</title>
<style>
  @page { margin: 8mm; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    color: #111827;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Arial, sans-serif;
  }
  .sheet {
    display: flex;
    flex-wrap: wrap;
    gap: 3mm;
    align-content: flex-start;
  }
  .label {
    box-sizing: border-box;
    padding: 2mm;
    border: 1px dashed #cbd5e1;
    border-radius: 1.5mm;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1mm;
    overflow: hidden;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .label .name {
    max-height: 2.4em;
    overflow: hidden;
    font-size: 8pt;
    font-weight: 700;
    line-height: 1.15;
    text-align: center;
    word-break: break-word;
  }
  .label .bc { width: 100%; }
  .label .code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 7pt;
    letter-spacing: 0.3px;
    text-align: center;
    word-break: break-all;
  }
  .label .price { font-size: 8pt; font-weight: 600; text-align: center; }
  @media print {
    .label { border-color: transparent; }
  }
</style>
</head>
<body>
  <div class="sheet">${labels}</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  // Beri waktu browser menyelesaikan layout sebelum membuka dialog cetak.
  window.setTimeout(() => win.print(), 300);
  return true;
}
