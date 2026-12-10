import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  text: string;
}

export default function EmptyState({ icon: Icon, title, text }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 pb-12 pt-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 text-blue-600">
        <Icon className="h-8 w-8" />
      </div>
      <p className="mt-4 font-semibold text-gray-800">{title}</p>
      <p className="text-sm text-gray-500">{text}</p>
    </div>
  );
}