import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useResetPasswordMutation } from "../features/password-reset/passwordResetApi";

// Jeda singkat agar pesan sukses sempat terlihat sebelum pindah halaman.
const REDIRECT_DELAY_MS = 1500;
const MIN_PASSWORD_LENGTH = 8;

export function useResetPassword(token: string) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [clientError, setClientError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [resetPassword, { isLoading, error: apiError }] =
    useResetPasswordMutation();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setClientError("");
    setSuccessMessage("");

    if (!token) {
      setClientError("Tautan reset tidak valid atau sudah kedaluwarsa.");
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setClientError(
        `Password minimal ${MIN_PASSWORD_LENGTH} karakter.`
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setClientError("Konfirmasi password tidak cocok.");
      return;
    }

    try {
      const result = await resetPassword({
        token,
        new_password: newPassword,
      }).unwrap();
      setSuccessMessage(
        result?.message || "Password berhasil diubah. Mengalihkan ke halaman masuk..."
      );
      setTimeout(() => navigate("/signin", { replace: true }), REDIRECT_DELAY_MS);
    } catch {
      // Error ditampilkan melalui state error RTK Query.
    }
  }

  const apiErrorMessage = apiError
    ? "data" in apiError
      ? (apiError.data as { message?: string })?.message ??
        "Gagal mengubah password."
      : "Gagal mengubah password. Periksa koneksi Anda."
    : null;

  return {
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    successMessage,
    errorMessage: clientError || apiErrorMessage || "",
    handleSubmit,
  };
}
