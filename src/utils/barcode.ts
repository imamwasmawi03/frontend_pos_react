// Encoder barcode Code 128 (subset B) tanpa dependency eksternal.
//
// Code 128 dipilih karena mendukung seluruh karakter ASCII 32–126 sehingga
// aman untuk barcode produk berisi angka, huruf, maupun tanda hubung.
//
// Referensi tabel pola: standar Code 128 (lebar bar/space per simbol).

/** Lebar bergantian bar/space (dimulai dari bar) untuk setiap nilai 0–106. */
const CODE128_PATTERNS: readonly string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213",
  "122312", "132212", "221213", "221312", "231212", "112232", "122132",
  "122231", "113222", "123122", "123221", "223211", "221132", "221231",
  "213212", "223112", "312131", "311222", "321122", "321221", "312212",
  "322112", "322211", "212123", "212321", "232121", "111323", "131123",
  "131321", "112313", "132113", "132311", "211313", "231113", "231311",
  "112133", "112331", "132131", "113123", "113321", "133121", "313121",
  "211331", "231131", "213113", "213311", "213131", "311123", "311321",
  "331121", "312113", "312311", "332111", "314111", "221411", "431111",
  "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114",
  "413111", "241112", "134111", "111242", "121142", "121241", "114212",
  "124112", "124211", "411212", "421112", "421211", "212141", "214121",
  "412121", "111143", "111341", "131141", "114113", "114311", "411113",
  "411311", "113141", "114131", "311141", "411131", "211412", "211214",
  "211232", "2331112",
] as const;

const START_B = 104;
const STOP = 106;
const CODE128B_OFFSET = 32;

export interface BarcodeLabelOptions {
  /** Tinggi bar dalam persen terhadap container (default 100). */
  height?: string;
  /** Lebar quiet zone dalam modul (default 10). */
  quietZone?: number;
  /** Class tambahan untuk elemen svg. */
  className?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Ubah teks menjadi deret lebar bar/space Code 128B.
 * Mengembalikan `null` bila teks kosong atau berisi karakter di luar ASCII 32–126.
 */
export function encodeCode128B(value: string): number[] | null {
  const text = value.trim();
  if (!text) return null;

  const codes: number[] = [START_B];

  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 32 || code > 126) return null;
    codes.push(code - CODE128B_OFFSET);
  }

  // Checksum: start + Σ(nilai × posisi), posisi mulai dari 1.
  let checksum = START_B;
  for (let i = 0; i < codes.length - 1; i += 1) {
    checksum += codes[i + 1] * (i + 1);
  }
  codes.push(checksum % 103, STOP);

  const widths: number[] = [];
  for (const code of codes) {
    for (const digit of CODE128_PATTERNS[code]) {
      widths.push(Number(digit));
    }
  }
  return widths;
}

/** Apakah teks dapat dirender sebagai barcode Code 128B. */
export function isEncodableBarcode(value: string): boolean {
  return encodeCode128B(value) !== null;
}

/**
 * Bangun markup `<svg>` barcode. Memakai `preserveAspectRatio="none"` agar
 * bar mengisi lebar container secara presisi (barcode tetap tajam karena vektor).
 */
export function barcodeSvgMarkup(
  value: string,
  options: BarcodeLabelOptions = {},
): string | null {
  const widths = encodeCode128B(value);
  if (!widths) return null;

  const quiet = options.quietZone ?? 10;
  const total = widths.reduce((sum, width) => sum + width, 0);
  const viewWidth = total + quiet * 2;
  const height = options.height ?? "100%";
  const className = options.className ? ` class="${escapeHtml(options.className)}"` : "";

  let x = quiet;
  const bars: string[] = [];
  widths.forEach((width, index) => {
    if (index % 2 === 0) {
      bars.push(
        `<rect x="${x}" y="0" width="${width}" height="100" fill="#000000" />`,
      );
    }
    x += width;
  });

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewWidth} 100" ` +
    `preserveAspectRatio="none" role="img" aria-label="Barcode ${escapeHtml(value)}"${className} ` +
    `style="display:block;width:100%;height:${height}">${bars.join("")}</svg>`
  );
}
