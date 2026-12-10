import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "selected_store_id";

interface StoreContextValue {
  /** null = Semua Toko */
  storeId: number | null;
  setStoreId: (id: number | null) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const readStoredId = (): number | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const n = Number(raw);
    return raw && Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [storeId, setStoreIdState] = useState<number | null>(readStoredId);

  const setStoreId = useCallback((id: number | null) => {
    setStoreIdState(id);
    try {
      if (id === null) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // abaikan jika storage tidak tersedia
    }
  }, []);

  const value = useMemo(() => ({ storeId, setStoreId }), [storeId, setStoreId]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStoreId(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStoreId harus dipakai di dalam <StoreProvider>");
  return ctx;
}