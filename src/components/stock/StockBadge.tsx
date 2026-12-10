interface StockBadgeProps {
  stock: number;
  min: number;
}

export default function StockBadge({ stock, min }: StockBadgeProps) {
  if (stock === 0)
    return (
      <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-semibold text-red-600">
        Habis
      </span>
    );
  if (stock <= min)
    return (
      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-600">
        Menipis
      </span>
    );
  return (
    <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-600">
      Aman
    </span>
  );
}