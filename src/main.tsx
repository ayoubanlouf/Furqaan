import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import { WebRouter } from "./WebRouter";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LanguageProvider } from "./i18n";
import { isTauriRuntime } from "./services/tauriBridge";

if (
  !isTauriRuntime() &&
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  import.meta.env.PROD
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <WebRouter />
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
