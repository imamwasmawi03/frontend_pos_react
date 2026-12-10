import type { ReactNode } from "react";
import Header from "./header";
import Sidebar from "./sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      <Header />

      <div className="flex flex-1 gap-6 p-4 sm:p-6">
        <Sidebar />

        <main className="min-w-0 flex-1 space-y-6">{children}</main>
      </div>
    </div>
  );
}