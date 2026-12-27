import React, { useCallback, useEffect, useState } from "react";
import App from "./App";
import { WebsiteDownloadPage } from "./pages/WebsiteDownloadPage";
import { WebsiteHomePage } from "./pages/WebsiteHomePage";
import { isTauriRuntime } from "./services/tauriBridge";

function getRoute(): "home" | "download" | "play" {
  if (typeof window === "undefined") return "play";
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith("/play")) return "play";
  if (path.startsWith("/download")) return "download";
  return "home";
}

export const WebRouter: React.FC = () => {
  const inTauri = isTauriRuntime();
  const [route, setRoute] = useState<"home" | "download" | "play">(() =>
    inTauri ? "play" : getRoute()
  );

  useEffect(() => {
    if (inTauri) return;
    const onPop = () => setRoute(getRoute());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [inTauri]);

  const navigate = useCallback((path: "/" | "/download" | "/play") => {
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", path);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
    setRoute(path === "/play" ? "play" : path === "/download" ? "download" : "home");
  }, []);

  if (inTauri || route === "play") {
    return <App />;
  }

  if (route === "download") {
    return (
      <WebsiteDownloadPage
        onBackHome={() => navigate("/")}
        onOpenPlayer={() => navigate("/play")}
      />
    );
  }

  return (
    <WebsiteHomePage
      onOpenPlayer={() => navigate("/play")}
      onOpenDownload={() => navigate("/download")}
    />
  );
};
