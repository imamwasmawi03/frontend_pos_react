import { formatDateTime } from "../hooks/order_hook";
import { getPrinterName, printReceiptBluetooth } from "./ble_printer";
import { notify } from "./notification";

export type PaperWidth = 58 | 80;

export interface StoreInfo {
  name: string;
  address?: string;
  phone?: string;
  footer?: string;
}

// Default struk bila data toko belum tersedia (mis. daftar toko belum dimuat).
// Nama/alamat/telepon sebenarnya berasal dari toko terpilih — lihat
// `useStoreReceipt()` yang memetakan `name_store`/`addres_store`/`number_store`.
export const STORE: StoreInfo = {
  name: "Nama Toko",
  address: "Alamat toko",
  phone: "08xx-xxxx-xxxx",
  footer: "Terima kasih sudah berbelanja",
};

// Sesuaikan dengan printer: 58 atau 80 (mm)
export const PAPER_WIDTH: PaperWidth = 58;

// Margin kanan-kiri struk (mm per sisi).
// Naikkan bila teks masih terpotong di printer thermal, turunkan bila terlalu lebar.
export const SIDE_PADDING_MM = 4;

// Tipe khusus struk: nominal boleh string (dari API) atau number (dari keranjang)
type Amount = number | string;

export interface ReceiptItem {
  product_name: string;
  qty: Amount;
  price: Amount;
  subtotal: Amount;
}

export interface ReceiptOrder {
  order_number: string;
  created_at: string;
  shipping_name?: string | null;
  items: ReceiptItem[];
  subtotal: Amount;
  shipping_cost: Amount;
  discount: Amount;
  /** Nama aturan diskon (opsional) agar struk lebih jelas. */
  discount_name?: string | null;
  /** Diskon member dari tier (opsional). */
  member_discount?: Amount | null;
  membership_tier_name?: string | null;
  /** Potongan dari penukaran point loyalitas. */
  redeem_discount?: Amount | null;
  /** Point yang ditukar pada transaksi ini. */
  points_redeemed?: Amount | null;
  /** Point yang didapat dari transaksi ini. */
  points_earned?: Amount | null;
  /** Saldo point setelah transaksi. */
  points_balance?: Amount | null;
  tax_amount?: Amount;
  service_charge?: Amount;
  total: Amount;
}

const rupiah = (value: Amount) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

interface PrintReceiptOptions {
  order: ReceiptOrder;
  store?: StoreInfo;
  paperWidth?: PaperWidth;
  paymentLabel: string;
  paymentStatusLabel?: string;
  paidAmount?: number;
  changeAmount?: number;
}

// Cegah teks dari database dibaca sebagai HTML
const esc = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const row = (label: string, value: string, cls = "") =>
  `<div class="row ${cls}"><span>${esc(label)}</span><span>${esc(value)}</span></div>`;

export const buildReceiptHtml = ({
  order,
  store = STORE,
  paperWidth = PAPER_WIDTH,
  paymentLabel,
  paymentStatusLabel,
  paidAmount,
  changeAmount,
}: PrintReceiptOptions) => {
  const fontSize = paperWidth === 58 ? 11 : 12;

  const items = order.items
    .map(
      (it: ReceiptItem) => `
        <div class="item">
          <div>${esc(it.product_name)}</div>
          ${row(`${it.qty} x ${rupiah(it.price)}`, rupiah(it.subtotal))}
        </div>`,
    )
    .join("");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Struk ${esc(order.order_number)}</title>
<style>
  @page { size: ${paperWidth}mm auto; margin: 0; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${paperWidth}mm; min-width: 0; background: #fff; color: #000; }
  body { font-family: "Courier New", Courier, monospace; font-size: ${fontSize}px; font-weight: 600; line-height: 1.35; }
  /* Lebar = lebar kertas; padding kanan-kiri masuk ke dalamnya (border-box) */
  .receipt {
    width: ${paperWidth}mm;
    padding: 2mm ${SIDE_PADDING_MM}mm 6mm;
    overflow-wrap: anywhere;
  }
  .center { text-align: center; }
  .title { font-size: ${fontSize + 3}px; font-weight: 700; }
  .line { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; gap: 6px; }
  .row span:first-child { min-width: 0; }
  .row span:last-child { text-align: right; white-space: nowrap; }
  .item { margin-bottom: 3px; }
  .total { font-size: ${fontSize + 2}px; font-weight: 700; }
</style>
</head>
<body>
  <div class="receipt">
    <div class="center">
      <div class="title">${esc(store.name)}</div>
      ${store.address ? `<div>${esc(store.address)}</div>` : ""}
      ${store.phone ? `<div>${esc(store.phone)}</div>` : ""}
    </div>
    <div class="line"></div>
    ${row("No", `#${order.order_number}`)}
    ${row("Tanggal", String(formatDateTime(order.created_at)))}
    ${row("Nama", order.shipping_name || "-")}
    <div class="line"></div>
    ${items}
    <div class="line"></div>
    ${row("Subtotal", rupiah(order.subtotal))}
    ${Number(order.shipping_cost) > 0 ? row("Ongkir", rupiah(order.shipping_cost)) : ""}
    ${Number(order.service_charge) > 0 ? row("Biaya Layanan", rupiah(order.service_charge ?? 0)) : ""}
    ${Number(order.tax_amount) > 0 ? row("PPN", rupiah(order.tax_amount ?? 0)) : ""}
    ${Number(order.discount) > 0 ? row(order.discount_name ? `Diskon · ${order.discount_name}` : "Diskon", `-${rupiah(order.discount)}`) : ""}
    ${Number(order.member_discount) > 0 ? row(order.membership_tier_name ? `Member · ${order.membership_tier_name}` : "Diskon Member", `-${rupiah(order.member_discount ?? 0)}`) : ""}
    ${Number(order.redeem_discount) > 0 ? row(order.points_redeemed ? `Tukar ${Number(order.points_redeemed).toLocaleString("id-ID")} Poin` : "Tukar Poin", `-${rupiah(order.redeem_discount ?? 0)}`) : ""}
    ${row("TOTAL", rupiah(order.total), "total")}
    <div class="line"></div>
    ${row("Pembayaran", paymentLabel)}
    ${paidAmount !== undefined ? row("Dibayar", rupiah(paidAmount)) : ""}
    ${changeAmount !== undefined ? row("Kembalian", rupiah(changeAmount)) : ""}
    ${paymentStatusLabel ? row("Status", paymentStatusLabel) : ""}
    ${Number(order.points_earned) > 0 ? row("Poin Didapat", `+${Number(order.points_earned).toLocaleString("id-ID")}`) : ""}
    ${order.points_balance !== undefined && order.points_balance !== null ? row("Saldo Poin", Number(order.points_balance).toLocaleString("id-ID")) : ""}
    <div class="line"></div>
    <div class="center">${esc(store.footer ?? "Terima kasih")}</div>
  </div>
</body>
</html>`;
};

// Cetak lewat iframe tersembunyi agar halaman dashboard tidak ikut tercetak
export const printReceipt = (options: PrintReceiptOptions) => {
  // Printer Bluetooth terhubung: cetak langsung tanpa dialog
  if (getPrinterName()) {
    printReceiptBluetooth({
      ...options,
      store: options.store ?? STORE,
      paperWidth: options.paperWidth ?? PAPER_WIDTH,
    }).catch((error: Error) =>
      notify.error(`Gagal mencetak: ${error.message}`),
    );
    return;
  }

  const paperWidth = options.paperWidth ?? PAPER_WIDTH;
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  // Iframe selebar kertas agar tinggi struk terukur sama seperti saat dicetak
  iframe.style.cssText = `position:fixed;left:-9999px;top:0;width:${paperWidth}mm;height:10px;border:0;`;

  iframe.onload = () => {
    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;
    const receipt = doc?.querySelector<HTMLElement>(".receipt");
    if (!win || !doc || !receipt) return;

    // Tinggi halaman mengikuti panjang struk (px ke mm). Diukur setelah
    // padding kanan-kiri aktif, jadi baris yang ikut terlipat sudah terhitung.
    const heightMm = Math.ceil((receipt.offsetHeight * 25.4) / 96) + 2;
    // Chrome bisa jatuh ke A4 bila tinggi terlalu kecil, jadi beri batas minimal.
    const pageHeight = Math.max(heightMm, 100);

    const pageSize = doc.createElement("style");
    pageSize.textContent = `@page { size: ${paperWidth}mm ${pageHeight}mm; margin: 0; }`;
    doc.head.appendChild(pageSize);

    win.onafterprint = () => iframe.remove();
    win.focus();
    win.print();
  };

  iframe.srcdoc = buildReceiptHtml(options);
  document.body.appendChild(iframe);
};