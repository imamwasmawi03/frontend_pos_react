// "2026-10-29 20:30:25.347612 +00:00" -> "29 Okt 2026"
export const formatDate = (value: string) => {
  const iso = value
    .replace(" ", "T")
    .replace(/\.(\d{3})\d*/, ".$1")
    .replace(" +", "+");
  const d = new Date(iso);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/** Waktu relatif untuk notification center: "Baru saja", "5 menit lalu", dst. */
export const formatRelativeTime = (value: string) => {
  const iso = value
    .replace(" ", "T")
    .replace(/\.(\d{3})\d*/, ".$1")
    .replace(" +", "+");
  const date = new Date(iso);
  if (isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return formatDate(value);

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  return formatDate(value);
};