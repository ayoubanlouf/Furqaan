import React from "react";
import { Download, Home, Library, Search } from "lucide-react";
import { ViewPage } from "../types";
import { useI18n } from "../i18n";

interface MobileBottomNavProps {
  activeView: ViewPage;
  activeDownloadsCount: number;
  onNavigate: (view: ViewPage) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  activeDownloadsCount,
  onNavigate,
}) => {
  const { t } = useI18n();

  const items: {
    id: "home" | "search" | "library" | "downloads";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick: () => void;
    badge?: number;
  }[] = [
    {
      id: "home",
      label: t("home"),
      icon: Home,
      active: activeView.kind === "home",
      onClick: () => onNavigate({ kind: "home" }),
    },
    {
      id: "search",
      label: t("shortcutSearch"),
      icon: Search,
      active: activeView.kind === "search",
      onClick: () => onNavigate({ kind: "search" }),
    },
    {
      id: "library",
      label: t("navLibrary"),
      icon: Library,
      active: activeView.kind === "library" || activeView.kind === "playlist" || activeView.kind === "reciter",
      onClick: () => onNavigate({ kind: "library", tab: "playlists" }),
    },
    {
      id: "downloads",
      label: t("navDownloads"),
      icon: Download,
      active: activeView.kind === "downloads",
      onClick: () => onNavigate({ kind: "downloads" }),
      badge: activeDownloadsCount > 0 ? activeDownloadsCount : undefined,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="min-h-16 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shrink-0 glass-surface border-t border-[var(--border-subtle)] px-2 flex items-center justify-around select-none z-30"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`relative flex-1 h-12 flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
              item.active
                ? "text-[var(--accent-emerald)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-semibold truncate max-w-[70px] leading-tight px-0.5">
              {item.label}
            </span>
            {item.badge !== undefined && (
              <span className="absolute top-1.5 right-1/4 px-1.5 py-0.2 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] text-[9px] font-bold tabular-nums">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
