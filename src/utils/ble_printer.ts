// Cetak ESC/POS ke printer thermal Bluetooth Low Energy (Web Bluetooth)
import type { ReceiptOrder, StoreInfo, PaperWidth } from "./print_receipt";
import { formatDateTime } from "../hooks/order_hook";

// Tipe minimal Web Bluetooth, supaya tidak perlu memasang paket tambahan
interface BleCharacteristic {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithResponse(data: BufferSource): Promise<void>;
  writeValueWithoutResponse(data: BufferSource): Promise<void>;
}
interface BleService {
  getCharacteristics(): Promise<BleCharacteristic[]>;
}
interface BleDevice extends EventTarget {
  name?: string;
  gatt?: {
    connected: boolean;
    connect(): Promise<{ getPrimaryServices(): Promise<BleService[]> }>;
    disconnect(): void;
  };
}
interface Ble {
  requestDevice(options: {
    acceptAllDevices: boolean;
    optionalServices: string[];
  }): Promise<BleDevice>;
}

// UUID service yang umum di printer thermal BLE.
// Kalau printer Anda memakai UUID lain, tambahkan di sini.
const SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
];

// Ukuran tiap kiriman (byte). Turunkan ke 20 kalau cetakan terpotong atau error.
const CHUNK_SIZE = 100;

let device: BleDevice | null = null;
let characteristic: BleCharacteristic | null = null;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export const subscribePrinter = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const getPrinterName = () => (device ? device.name || "Printer BLE" : null);
export const isBluetoothSupported = () =>
  typeof navigator !== "undefined" && "bluetooth" in navigator;

const openCharacteristic = async (target: BleDevice) => {
  if (!target.gatt) throw new Error("Perangkat ini tidak mendukung koneksi GATT.");
  const server = await target.gatt.connect();
  for (const service of await server.getPrimaryServices()) {
    const found = (await service.getCharacteristics()).find(
      (c) => c.properties.write || c.properties.writeWithoutResponse,
    );
    if (found) return found;
  }
  target.gatt.disconnect();
  throw new Error("Jalur tulis printer tidak ditemukan. Cek UUID service printer.");
};

// Harus dipanggil dari klik tombol (aturan browser)
export const connectPrinter = async () => {
  if (!isBluetoothSupported()) {
    throw new Error("Browser ini tidak mendukung Web Bluetooth. Pakai Chrome atau Edge.");
  }
  const bluetooth = (navigator as unknown as { bluetooth: Ble }).bluetooth;
  const selected = await bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: SERVICES,
  });
  characteristic = await openCharacteristic(selected);
  device = selected;
  selected.addEventListener("gattserverdisconnected", () => {
    if (device === selected) characteristic = null;
  });
  notify();
};

export const disconnectPrinter = () => {
  const current = device;
  device = null;
  characteristic = null;
  current?.gatt?.disconnect();
  notify();
};

const send = async (data: Uint8Array<ArrayBuffer>) => {
  if (!device) throw new Error("Printer belum terhubung.");
  // Sambung ulang otomatis kalau printer sempat tidur atau terputus
  if (!characteristic || !device.gatt?.connected) {
    characteristic = await openCharacteristic(device);
  }
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    const chunk = data.slice(i, i + CHUNK_SIZE);
    if (characteristic.properties.write) {
      await characteristic.writeValueWithResponse(chunk);
    } else {
      await characteristic.writeValueWithoutResponse(chunk);
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
  }
};

// ===== Penyusunan struk =====
export interface EscPosReceipt {
  order: ReceiptOrder;
  store: StoreInfo;
  paperWidth: PaperWidth;
  paymentLabel: string;
  paymentStatusLabel?: string;
  paidAmount?: number;
  changeAmount?: number;
}

// Printer thermal umumnya hanya aman dengan karakter ASCII
const clean = (value: unknown) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7e]/gu, "?");

const rupiah = (value: number | string) =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const wrap = (text: string, width: number) => {
  const lines: string[] = [];
  let rest = clean(text).trim();
  while (rest.length > width) {
    let cut = rest.lastIndexOf(" ", width);
    if (cut <= 0) cut = width;
    lines.push(rest.slice(0, cut));
    rest = rest.slice(cut).trim();
  }
  lines.push(rest);
  return lines;
};

// Kiri dan kanan dalam satu baris; pindah baris kalau tidak muat
const columns = (left: string, right: string, width: number) => {
  const l = clean(left);
  const r = clean(right);
  if (l.length + r.length < width) return [l + " ".repeat(width - l.length - r.length) + r];
  return [...wrap(l, width), ...wrap(r, width).map((x) => x.padStart(width))];
};

export const buildEscPos = ({
  order,
  store,
  paperWidth,
  paymentLabel,
  paymentStatusLabel,
  paidAmount,
  changeAmount,
}: EscPosReceipt) => {
  const width = paperWidth === 58 ? 32 : 48;
  const bytes: number[] = [];
  const cmd = (...b: number[]) => bytes.push(...b);
  const print = (lines: string[]) =>
    lines.forEach((line) => {
      for (const ch of line) bytes.push(ch.charCodeAt(0));
      bytes.push(0x0a);
    });
  const pair = (l: string, r: string) => print(columns(l, r, width));
  const divider = () => print(["-".repeat(width)]);
  const center = () => cmd(0x1b, 0x61, 1);
  const left = () => cmd(0x1b, 0x61, 0);
  const bold = (on: boolean) => cmd(0x1b, 0x45, on ? 1 : 0);

  cmd(0x1b, 0x40); // reset printer
  center();
  bold(true);
  print(wrap(store.name, width));
  bold(false);
  if (store.address) print(wrap(store.address, width));
  if (store.phone) print(wrap(store.phone, width));
  left();
  divider();
  pair("No", `#${order.order_number}`);
  pair("Tanggal", String(formatDateTime(order.created_at)));
  pair("Nama", order.shipping_name || "-");
  divider();
  for (const it of order.items) {
    print(wrap(it.product_name, width));
    pair(`${it.qty} x ${rupiah(it.price)}`, rupiah(it.subtotal));
  }
  divider();
  pair("Subtotal", rupiah(order.subtotal));
  if (Number(order.shipping_cost) > 0) pair("Ongkir", rupiah(order.shipping_cost));
  if (Number(order.discount) > 0)
    pair(order.discount_name ? `Diskon ${order.discount_name}` : "Diskon", `-${rupiah(order.discount)}`);
  if (Number(order.member_discount) > 0)
    pair(
      order.membership_tier_name ? `Member ${order.membership_tier_name}` : "Diskon Member",
      `-${rupiah(order.member_discount ?? 0)}`,
    );
  bold(true);
  pair("TOTAL", rupiah(order.total));
  bold(false);
  divider();
  pair("Pembayaran", paymentLabel);
  if (paidAmount !== undefined) pair("Dibayar", rupiah(paidAmount));
  if (changeAmount !== undefined) pair("Kembalian", rupiah(changeAmount));
  if (paymentStatusLabel) pair("Status", paymentStatusLabel);
  divider();
  center();
  print(wrap(store.footer ?? "Terima kasih", width));
  left();
  cmd(0x1b, 0x64, 4); // majukan kertas 4 baris

  return new Uint8Array(bytes);
};

// Antrean supaya dua cetakan tidak tercampur
export const printReceiptBluetooth = (receipt: EscPosReceipt) => {
  const job = queue.then(() => send(buildEscPos(receipt)));
  queue = job.catch(() => undefined);
  return job;
};