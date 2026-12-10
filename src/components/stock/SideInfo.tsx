import type { ReactNode } from "react";

interface SideInfoProps {
  title: string;
  children: ReactNode;
}

export default function SideInfo({ title, children }: SideInfoProps) {
  return (
    <div className="h-fit rounded-2xl bg-gradient-to-br from-blue-50 to-white p-5 ring-1 ring-blue-100">
      <p className="text-sm font-semibold text-gray-800">{title}</p>
      <div className="mt-2 space-y-2 text-sm text-gray-500">{children}</div>
    </div>
  );
}