import { Package } from "lucide-react";
import type { Option } from "../../hooks/stock_hook";
import { selectClass } from "./styles";

interface ProductSelectProps {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  disabled?: boolean;
}

export default function ProductSelect({
  id,
  value,
  onChange,
  options,
  disabled,
}: ProductSelectProps) {
  return (
    <div className="relative">
      <Package className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={selectClass}
      >
        <option value="">
          {disabled ? "Pilih toko di header dulu" : "Pilih produk"}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}