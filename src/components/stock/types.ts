import type { useStock } from "../../hooks/stock_hook";

// Tipe seluruh nilai yang dikembalikan hook useStock
export type StockCtx = ReturnType<typeof useStock>;