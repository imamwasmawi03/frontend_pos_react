import { useEffect, useRef, useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query/react";
import { useGetHeaderStoresQuery } from "../features/store/storeApi";
import type { Store } from "../types/dto_store";
import { useStoreId } from "../context/StoreContext";
import { useSession } from "../context/SessionContext";
import { isSuperAdmin, roleLabel } from "../utils/roles";

// Daftar toko di header tanpa pagination: ambil sekali dengan page_size besar
const HEADER_STORE_LIMIT = 100;

export function useHeader() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { storeId, setStoreId } = useStoreId(); // null = belum ada toko terpilih
  const { email, role } = useSession();
  // SUPER_ADMIN tidak memakai konteks toko, jadi query daftar toko dilewati.
  const superAdmin = isSuperAdmin(role);

  const { data, isLoading, isError, refetch } = useGetHeaderStoresQuery(
    superAdmin
      ? skipToken
      : {
          page: 1,
          page_size: HEADER_STORE_LIMIT,
          order_by: "id",
          order_direction: "asc",
        },
  );
  const stores: Store[] = data?.data ?? [];

  const selectedStore = stores.find((s) => s.id === storeId) ?? null;
  const label = selectedStore
    ? selectedStore.name_store
    : isLoading
      ? "Memuat toko..."
      : "Belum ada toko";

  // Info user di header
  const userName = email ?? "Pengguna";
  const userRole = roleLabel(role);

  // Selalu ada toko terpilih: kalau kosong atau sudah tidak ada, pilih toko pertama
  useEffect(() => {
    if (!data) return;
    if (stores.some((s) => s.id === storeId)) return;

    const fallbackId = stores[0]?.id ?? null;
    if (fallbackId !== storeId) setStoreId(fallbackId);
  }, [data, stores, storeId, setStoreId]);

  // Tutup dropdown saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => setOpen((v) => !v);

  const choose = (id: number) => {
    setStoreId(id);
    setOpen(false);
  };

  return {
    // data
    stores,
    storeId,
    label,
    userName,
    userRole,
    // status
    isLoading,
    isError,
    refetch,
    // ui state
    open,
    menuRef,
    // handlers
    toggle,
    choose,
  };
}