import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  useResendVerificationMutation,
  useVerifyEmailMutation,
} from "../features/register/registerApi";

export type VerifyStatus = "idle" | "verifying" | "success" | "error";

function apiMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data;
    if (data?.message) return data.message;
  }
  return fallback;
}

export function useVerifyEmail(token: string, emailParam: string) {
  const [email, setEmail] = useState(emailParam);
  const [status, setStatus] = useState<VerifyStatus>(token ? "verifying" : "idle");
  const [message, setMessage] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  const [verifyEmail] = useVerifyEmailMutation();
  const [resendVerification, { isLoading: isResending }] =
    useResendVerificationMutation();
  // Cegah verifikasi terpanggil dua kali (React StrictMode / re-render).
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    verifyEmail({ token })
      .unwrap()
      .then((result) => {
        setStatus("success");
        setMessage(
          result.message ??
            "Email berhasil diverifikasi. Akun Anda sudah aktif dan bisa digunakan untuk masuk."
        );
      })
      .catch((error: unknown) => {
        setStatus("error");
        setMessage(
          apiMessage(error, "Tautan verifikasi tidak valid atau sudah kedaluwarsa.")
        );
      });
  }, [token, verifyEmail]);

  async function handleResend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResendMessage("");
    setResendError("");

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setResendError("Format email tidak valid.");
      return;
    }

    try {
      const result = await resendVerification({ email }).unwrap();
      setResendMessage(
        result.message ??
          "Jika email terdaftar dan belum diverifikasi, tautan verifikasi telah dikirim."
      );
    } catch (error) {
      setResendError(
        apiMessage(error, "Gagal mengirim ulang email. Silakan coba lagi.")
      );
    }
  }

  return {
    email,
    setEmail,
    status,
    message,
    resendMessage,
    resendError,
    isResending,
    handleResend,
  };
}
