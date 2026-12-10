import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router";
import {
  useRegisterMutation,
  type RegisterRequest,
} from "../features/register/registerApi";

export type SignUpPayload = RegisterRequest;

// Jeda singkat agar alert sukses sempat terlihat sebelum pindah halaman.
const REDIRECT_DELAY_MS = 1500;

export const STEPS = [
  { title: "Akun", desc: "Data pemilik" },
  { title: "Toko", desc: "Info usaha" },
  { title: "Selesai", desc: "Logo & konfirmasi" },
];

const initialForm: SignUpPayload = {
  full_name: "",
  email: "",
  password: "",
  name_store: "",
  addres_store: "",
  number_store: "",
  logo_store: "",
};

export function useRegister() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<SignUpPayload>(initialForm);
  // Hanya untuk validasi di sisi klien, tidak dikirim ke API
  const [confirmPassword, setConfirmPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [clientError, setClientError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [register, { isLoading, error: apiError }] = useRegisterMutation();
  const navigate = useNavigate();

  const isLast = step === STEPS.length - 1;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Validasi per langkah, mengembalikan pesan error atau "" jika valid
  const validate = (s: number): string => {
    if (s === 0) {
      if (!form.full_name.trim()) return "Nama lengkap wajib diisi.";
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Format email tidak valid.";
      if (form.password.length < 6) return "Password minimal 6 karakter.";
      if (form.password !== confirmPassword)
        return "Konfirmasi password tidak cocok.";
    }
    if (s === 1) {
      if (!form.name_store.trim()) return "Nama toko wajib diisi.";
      if (!form.addres_store.trim()) return "Alamat toko wajib diisi.";
      if (!/^[0-9+\-\s]{8,}$/.test(form.number_store))
        return "Nomor telepon toko tidak valid.";
    }
    if (s === 2) {
      if (!terms) return "Anda harus menyetujui Syarat & Ketentuan.";
    }
    return "";
  };

  const next = () => {
    const msg = validate(step);
    if (msg) return setClientError(msg);
    setClientError("");
    setStep((s) => s + 1);
  };

  const back = () => {
    setClientError("");
    setStep((s) => s - 1);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isLast) return next(); // Enter di langkah awal = lanjut

    const msg = validate(step);
    if (msg) return setClientError(msg);
    setClientError("");
    setSuccessMessage("");

    try {
      const result = await register(form).unwrap();
      setSuccessMessage(
        result?.message ||
          "Pendaftaran berhasil. Silakan cek email Anda untuk verifikasi akun."
      );
      const email = encodeURIComponent(form.email.trim());
      setTimeout(
        () => navigate(`/verify-email?email=${email}`, { replace: true }),
        REDIRECT_DELAY_MS
      );
    } catch {
      // Error ditampilkan melalui state error RTK Query.
    }
  };

  const apiErrorMessage = apiError
    ? "data" in apiError
      ? (apiError.data as { message?: string })?.message ?? "Pendaftaran gagal."
      : "Pendaftaran gagal. Periksa koneksi Anda."
    : null;

  return {
    // state
    step,
    isLast,
    form,
    confirmPassword,
    terms,
    loading: isLoading || !!successMessage,
    success: successMessage,
    error: clientError || apiErrorMessage || "",
    // setters / handlers
    setConfirmPassword,
    setTerms,
    handleChange,
    next,
    back,
    handleSubmit,
  };
}