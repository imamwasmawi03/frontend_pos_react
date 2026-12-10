import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { store } from "./store/store";
import { queryClient } from "./utils/queryClient";
import { SessionProvider } from "./context/SessionContext";
import { StoreProvider } from "./context/StoreContext";
import { ConfirmHost } from "./components/ui/ConfirmHost";
import { NotifyHost } from "./components/ui/NotifyHost";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StoreProvider>
            {children}
            <NotifyHost />
            <ConfirmHost />
          </StoreProvider>
        </SessionProvider>
      </QueryClientProvider>
    </Provider>
  );
}