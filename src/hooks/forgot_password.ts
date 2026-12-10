import { useState, type FormEvent } from "react";
import { useForgotPasswordMutation } from "../features/password-reset/passwordResetApi";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export function useForgotPassword() {
  const [email, setEmail] = useState("");
  const [clientError, setClientError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [forgotPassword, { isLoading, error: apiError }] =
    useForgotPasswordMutation();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setClientError("");
    setSuccessMessage("");

    if (!EMAIL_PATTERN.test(email.trim())) {
      setClientError("Format email tidak valid.");
      return;
    }

    try {
      const result = await forgotPassword({ email: email.trim() }).unwrap();
      setSuccessMessage(
        result?.message ||
          "Jika email terdaftar, tautan reset password telah dikirim."
      );
    } catch {
      // Error ditampilkan melalui state error RTK Query.
    }
  }

  const apiErrorMessage = apiError
    ? "data" in apiError
      ? (apiError.data as { message?: string })?.message ??
        "Gagal mengirim tautan reset password."
      : "Gagal mengirim tautan reset password. Periksa koneksi Anda."
    : null;

  return {
    email,
    setEmail,
    isLoading,
    successMessage,
    errorMessage: clientError || apiErrorMessage || "",
    handleSubmit,
  };
}
