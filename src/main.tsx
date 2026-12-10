import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "react-light-notifications/lib/main.css";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { AppProviders } from "./Providers";
import AuthBootstrap from "./AuthBootstrap";


createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProviders>
      <AuthBootstrap>
        <RouterProvider router={router} />
      </AuthBootstrap>
    </AppProviders>
  </StrictMode>
);