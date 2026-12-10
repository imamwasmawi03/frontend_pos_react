import { barcodeSvgMarkup } from "../../utils/barcode";

interface BarcodeProps {
  value: string;
  /** Tinggi area barcode dalam CSS (default 3rem). */
  height?: string;
  className?: string;
}

/**
 * Render barcode Code 128B sebagai SVG.
 *
 * Bila teks tidak dapat di-encode (kosong/non-ASCII), tampilkan pesan singkat
 * agar label cetak tidak menampilkan barcode rusak.
 */
export default function Barcode({ value, height = "3rem", className }: BarcodeProps) {
  const markup = barcodeSvgMarkup(value);

  if (!markup) {
    return (
      <div
        className={`flex items-center justify-center rounded-md border border-dashed border-gray-300 bg-gray-50 text-[10px] font-medium text-gray-400 ${
          className ?? ""
        }`}
        style={{ height }}
      >
        Barcode tidak valid
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{ height }}
      // Markup dibuat sendiri dan sudah di-escape di `barcodeSvgMarkup`.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
