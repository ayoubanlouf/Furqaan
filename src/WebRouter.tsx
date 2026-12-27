import React, { useCallback, useEffect, useState } from "react";
import App from "./App";
import { WebsiteLayout, WebsiteRoute } from "./components/WebsiteLayout";
import { WebsiteAboutPage } from "./pages/WebsiteAboutPage";
import { WebsiteChangelogPage } from "./pages/WebsiteChangelogPage";
import { WebsiteDownloadPage } from "./pages/WebsiteDownloadPage";
import { WebsiteHomePage } from "./pages/WebsiteHomePage";
import { isTauriRuntime } from "./services/tauriBridge";

function getRoute(): WebsiteRoute {
  if (typeof window === "undefined") return "play";
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith("/play")) return "play";
  if (path.startsWith("/download")) return "download";
  if (path.startsWith("/changelog")) return "changelog";
  if (path.startsWith("/about")) return "about";
  return "home";
}

function scrollForHash(hash: string) {
  const scroller = document.getElementById("website-scroll");
  if (hash === "#features") {
    requestAnimationFrame(() => {
      document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
    });
  } else if (scroller) {
    scroller.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export const WebRouter: React.FC = () => {
  const inTauri = isTauriRuntime();
  const [route, setRoute] = useState<WebsiteRoute>(() =>
    inTauri ? "play" : getRoute()
  );

  useEffect(() => {
    if (inTauri) return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const onPop = () => {
      const next = getRoute();
      setRoute(next);
      if (next === "home") {
        setTimeout(() => scrollForHash(window.location.hash), 30);
      } else {
        document.getElementById("website-scroll")?.scrollTo({ top: 0 });
      }
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onPop);
    };
  }, [inTauri]);

  const navigate = useCallback(
    (path: "/" | "/download" | "/changelog" | "/about" | "/play", hash = "") => {
      if (typeof window !== "undefined") {
        const target = `${path}${hash}`;
        if (`${window.location.pathname}${window.location.hash}` !== target) {
          window.history.pushState({}, "", target);
        }
      }
      const next: WebsiteRoute =
        path === "/play"
          ? "play"
          : path === "/download"
          ? "download"
          : path === "/changelog"
          ? "changelog"
          : path === "/about"
          ? "about"
          : "home";
      setRoute(next);
      if (next === "home") {
        setTimeout(() => scrollForHash(hash), 20);
      } else {
        document.getElementById("website-scroll")?.scrollTo({ top: 0 });
      }
    },
    []
  );

  if (inTauri || route === "play") {
    return <App />;
  }

  return (
    <WebsiteLayout activeRoute={route} onNavigate={navigate}>
      {route === "download" && (
        <WebsiteDownloadPage onOpenChangelog={() => navigate("/changelog")} />
      )}
      {route === "changelog" && <WebsiteChangelogPage />}
      {route === "about" && <WebsiteAboutPage />}
      {route === "home" && (
        <WebsiteHomePage
          onOpenPlayer={() => navigate("/play")}
          onOpenDownload={() => navigate("/download")}
        />
      )}
    </WebsiteLayout>
  );
};
