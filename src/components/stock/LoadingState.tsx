import { Loader2 } from "lucide-react";

export default function LoadingState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 pb-12 pt-4 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      <p className="mt-4 text-sm text-gray-500">{text}</p>
    </div>
  );
}