import { useCallback, useEffect, useRef, useState } from "react";

// ===== Tipe minimal BarcodeDetector (belum ada di lib DOM TypeScript) =====
interface DetectedBarcode {
  rawValue: string;
  format: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
  readonly formats?: string[];
}
interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

const getDetectorCtor = (): BarcodeDetectorCtor | null =>
  (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null;

/** Alasan kamera tidak tersedia (null = didukung). */
export type CameraUnsupportedReason =
  | "insecure" // bukan HTTPS/localhost -> getUserMedia tidak tersedia
  | "no-media" // browser tidak punya MediaDevices
  | "no-detector"; // browser tidak punya BarcodeDetector

/** Cek dukungan scan kamera beserta alasannya. */
export function getCameraSupport():
  | { ok: true; reason: null }
  | { ok: false; reason: CameraUnsupportedReason } {
  if (typeof navigator === "undefined") return { ok: false, reason: "no-media" };

  if (!window.isSecureContext) return { ok: false, reason: "insecure" };
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, reason: "no-media" };
  if (getDetectorCtor() === null) return { ok: false, reason: "no-detector" };

  return { ok: true, reason: null };
}

/** Apakah browser mendukung kamera + BarcodeDetector. */
export function isCameraScanSupported(): boolean {
  return getCameraSupport().ok;
}

/** Pesan ramah untuk alasan tidak didukung. */
export function cameraUnsupportedMessage(reason: CameraUnsupportedReason): string {
  switch (reason) {
    case "insecure":
      return "Kamera butuh koneksi aman (HTTPS atau localhost). Buka aplikasi lewat HTTPS.";
    case "no-detector":
      return "Browser ini belum mendukung pembaca barcode kamera (BarcodeDetector). Gunakan Chrome/Edge terbaru, atau scanner genggam.";
    default:
      return "Browser ini tidak mengizinkan akses kamera. Gunakan Chrome/Edge terbaru.";
  }
}

/** Format barcode yang paling umum dipakai untuk produk retail. */
const PREFERRED_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "codabar",
  "qr_code",
];

export type CameraScanState = "idle" | "starting" | "running" | "error";

export interface UseBarcodeCameraOptions {
  /** Dipanggil sekali per kode baru yang terbaca. */
  onDetect: (code: string) => Promise<unknown> | void;
  /** Jeda (ms) sebelum kode yang sama boleh terbaca lagi. */
  cooldownMs?: number;
}

/**
 * Kamera belakang + BarcodeDetector untuk scan barcode di POS.
 * Mengembalikan state & handler start/stop; video dirender ke `videoRef`.
 */
export function useBarcodeCamera({ onDetect, cooldownMs = 1500 }: UseBarcodeCameraOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const lastCodeRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const onDetectRef = useRef(onDetect);

  // Selalu pakai callback terbaru tanpa membuat ulang kamera.
  useEffect(() => {
    onDetectRef.current = onDetect;
  }, [onDetect]);

  const [state, setState] = useState<CameraScanState>("idle");
  const [error, setError] = useState<string | null>(null);
  // Dihitung saat mount saja (aman dari perubahan insecure-context).
  const [support] = useState(getCameraSupport);

  // Diagnostik: jelaskan kenapa tombol kamera nonaktif (lihat console).
  useEffect(() => {
    if (!support.ok) {
      console.info(
        `[Scan Kamera] Nonaktif (${support.reason}). ` +
          `secureContext=${window.isSecureContext}, ` +
          `BarcodeDetector=${Boolean((globalThis as { BarcodeDetector?: unknown }).BarcodeDetector)}, ` +
          `getUserMedia=${Boolean(navigator.mediaDevices?.getUserMedia)}`,
      );
    }
  }, [support]);

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setState("idle");
  }, []);

  const start = useCallback(async () => {
    const Ctor = getDetectorCtor();
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
      setError("Browser ini tidak mendukung scan kamera. Gunakan Chrome/Edge terbaru.");
      setState("error");
      return;
    }

    setError(null);
    setState("starting");
    cancelledRef.current = false;
    try {
      // Format yang didukung perangkat (fallback ke preferensi retail).
      let formats = PREFERRED_FORMATS;
      if (Ctor.getSupportedFormats) {
        const supported = await Ctor.getSupportedFormats();
        if (supported.length > 0) {
          const filtered = PREFERRED_FORMATS.filter((f) => supported.includes(f));
          formats = filtered.length > 0 ? filtered : supported;
        }
      }
      const detector = new Ctor({ formats });

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;

      // Panel sudah ditutup saat kamera sedang dibuka -> batalkan.
      if (cancelledRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setState("idle");
        return;
      }
      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      // Sebagian browser menolak play() tanpa gesture; abaikan jika sudah ada stream.
      try {
        await video.play();
      } catch {
        /* autoplay diblokir; deteksi tetap berjalan selama frame tersedia */
      }

      if (cancelledRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        return;
      }
      setState("running");

      const tick = async () => {
        if (cancelledRef.current || !streamRef.current || !videoRef.current) return;
        // Lewati frame saat video belum punya dimensi.
        if (videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) {
          try {
            const results = await detector.detect(videoRef.current);
            const code = results[0]?.rawValue?.trim();
            const now = Date.now();
            const last = lastCodeRef.current;
            if (code && (code !== last.code || now - last.at > cooldownMs)) {
              lastCodeRef.current = { code, at: now };
              // Getarkan singkat sebagai tanda berhasil (bila didukung).
              navigator.vibrate?.(60);
              void onDetectRef.current(code);
            }
          } catch {
            // Frame tidak bisa dibaca (mis. transisi kamera) -> lanjutkan.
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      const message =
        (err as { name?: string })?.name === "NotAllowedError"
          ? "Akses kamera ditolak. Izinkan kamera di browser lalu coba lagi."
          : (err as { message?: string })?.message ??
            "Kamera tidak dapat dibuka.";
      setError(message);
      setState("error");
      stop();
    }
  }, [cooldownMs, stop]);

  // Hentikan kamera saat komponen dilepas.
  useEffect(() => () => stop(), [stop]);

  return { videoRef, state, error, support, start, stop };
}