import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useLoginMutation } from "../features/auth/authApi";
import { saveOtpChallenge } from "../features/auth/otpChallenge";

export function useAuth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [login, { isLoading, error }] = useLoginMutation();
  const navigate = useNavigate();
  const location = useLocation();

  // Halaman asal (mis. dari Guard) hanya dipakai bila role boleh membukanya.
  const from: string | undefined = location.state?.from?.pathname;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMessage(null);

    try {
      const result = await login({ email, password }).unwrap();

      // Langkah 1 selesai: belum ada token. Simpan challenge lalu minta OTP.
      const challenge = {
        challengeId: result.challenge_id,
        email: result.email ?? email.trim().toLowerCase(),
        from,
      };
      saveOtpChallenge(challenge);

      setSuccessMessage(result.message || "Kode OTP telah dikirim ke email Anda.");

      navigate("/verify-code", {
        state: {
          ...challenge,
          message: result.message,
          expiresInSeconds: result.expires_in_seconds,
        },
      });
    } catch {
      // Error ditampilkan melalui state error RTK Query.
    }
  }

  const errorMessage = error
    ? "data" in error
      ? (error.data as { message?: string })?.message ??
        "Email atau password salah."
      : "Login gagal. Periksa koneksi Anda."
    : null;

  return {
    email,
    setEmail,
    password,
    setPassword,
    isLoading,
    successMessage,
    errorMessage,
    handleSubmit,
  };
}
