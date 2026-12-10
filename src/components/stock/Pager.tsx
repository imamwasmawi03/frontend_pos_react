import { ChevronLeft, ChevronRight } from "lucide-react";

interface PagerProps {
  from: number;
  to: number;
  total: number;
  page: number;
  totalPages: number;
  onPage: (n: number) => void;
  label: string;
}

export default function Pager({
  from,
  to,
  total,
  page,
  totalPages,
  onPage,
  label,
}: PagerProps) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 p-6 sm:flex-row">
      <p className="text-sm text-gray-500">
        Menampilkan{" "}
        <span className="font-semibold text-gray-800">
          {from}–{to}
        </span>{" "}
        dari <span className="font-semibold text-gray-800">{total}</span> {label}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPage(n)}
            className={
              n === page
                ? "flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-md shadow-blue-200"
                : "flex h-9 w-9 items-center justify-center rounded-xl text-sm font-medium text-gray-600 transition hover:bg-blue-50 hover:text-blue-600"
            }
          >
            {n}
          </button>
        ))}

        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={page === totalPages}
          onClick={() => onPage(page + 1)}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-500"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}