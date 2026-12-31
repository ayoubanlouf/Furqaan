import React, { useEffect, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  Loader2,
  Minus,
  PanelRight,
  Search,
  Settings,
  Square,
  WifiOff,
  X,
} from "lucide-react";
import { isDesktopTauri, isTauriRuntime } from "../services/tauriBridge";
import { ViewPage } from "../types";
import { useI18n } from "../i18n";

interface TopBarProps {
  canGoBack: boolean;
  canGoForward: boolean;
  activeView: ViewPage;
  globalQuery: string;
  offlineMode: boolean;
  activeDownloadsCount: number;
  hasAvailableUpdate?: boolean;
  installingUpdate?: boolean;
  updateDownloadPct?: number | null;
  rightPanelOpen: boolean;
  onBack: () => void;
  onForward: () => void;
  onNavigate: (view: ViewPage) => void;
  onGlobalQueryChange: (q: string) => void;
  onSearchFocusChange?: (focused: boolean) => void;
  onToggleOfflineMode: () => void;
  onToggleRightPanel: () => void;
  onOpenSettings: () => void;
  onOpenUpdateDialog?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  canGoBack,
  canGoForward,
  activeView,
  globalQuery,
  offlineMode,
  activeDownloadsCount,
  hasAvailableUpdate = false,
  installingUpdate = false,
  updateDownloadPct = null,
  rightPanelOpen,
  onBack,
  onForward,
  onNavigate,
  onGlobalQueryChange,
  onSearchFocusChange,
  onToggleOfflineMode,
  onToggleRightPanel,
  onOpenSettings,
  onOpenUpdateDialog,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inTauri = isTauriRuntime();
  const isDesktop = isDesktopTauri();
  const { t } = useI18n();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleMinimize = () => {
    if (inTauri) getCurrentWindow().minimize();
  };

  const handleToggleMaximize = () => {
    if (inTauri) getCurrentWindow().toggleMaximize();
  };

  const handleClose = () => {
    if (inTauri) getCurrentWindow().close();
  };

  return (
    <header
      data-tauri-drag-region
      className="h-14 shrink-0 px-3 flex items-center justify-between gap-3 select-none drag-region"
    >
      {/* Left: Brand + History Nav */}
      <div className="flex items-center gap-2.5 no-drag">
        {canGoBack &&
          (activeView.kind === "playlist" || activeView.kind === "reciter") && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t("goBack")}
              className="md:hidden w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className={`${
            canGoBack &&
            (activeView.kind === "playlist" || activeView.kind === "reciter")
              ? "hidden md:flex"
              : "flex"
          } items-center gap-2 px-2 py-1 rounded-xl hover:bg-white/[0.05] transition-colors cursor-pointer`}
          title="Furqaan"
        >
          <div
            className="w-8 h-8 rounded-xl bg-[var(--accent-emerald-soft)] border flex items-center justify-center transition-colors"
            style={{ borderColor: "var(--accent-emerald)" }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 200 200"
              fill="none"
              aria-hidden="true"
              className="text-[var(--accent-emerald)]"
            >
              <rect x="80" y="48" width="8" height="22" rx="4" fill="var(--accent-gold)" />
              <rect x="92" y="34" width="8" height="36" rx="4" fill="var(--accent-gold)" />
              <rect x="104" y="34" width="8" height="36" rx="4" fill="var(--accent-gold)" />
              <rect x="116" y="48" width="8" height="22" rx="4" fill="var(--accent-gold)" />
              <path d="M52 76 C68 71, 86 75, 96 83 L96 124 C84 117, 66 115, 46 118 Z" fill="currentColor" />
              <path d="M148 76 C132 71, 114 75, 104 83 L104 124 C116 117, 134 115, 154 118 Z" fill="currentColor" />
              <path d="M38 79 L32 121 C31 125, 34 128, 38 129 C64 132, 82 134, 92 142 L108 142 C118 134, 136 132, 162 129 C166 128, 169 125, 168 121 L162 79" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M74 138 L56 164 M126 138 L144 164" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)] hidden sm:inline">
            Furqaan
          </span>
        </button>

        <div className="hidden md:flex items-center gap-1 ml-1">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label={t("goBack")}
            className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label={t("goForward")}
            className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center: Home Pill + Spotify-style Search Bar */}
      <div className="flex-1 max-w-[540px] flex items-center gap-2 no-drag">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          aria-label={t("home")}
          title={t("home")}
          className={`hidden md:flex w-10 h-10 rounded-full border items-center justify-center shrink-0 transition-colors cursor-pointer ${
            activeView.kind === "home"
              ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)] text-[var(--accent-emerald)]"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Home className="w-4 h-4" />
        </button>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="search"
            value={globalQuery}
            onFocus={() => {
              onSearchFocusChange?.(true);
              if (
                activeView.kind !== "search" &&
                activeView.kind !== "playlist" &&
                activeView.kind !== "reciter"
              ) {
                onNavigate({ kind: "search" });
              }
            }}
            onBlur={() => onSearchFocusChange?.(false)}
            onChange={(e) => {
              onGlobalQueryChange(e.target.value);
              if (
                activeView.kind !== "search" &&
                activeView.kind !== "playlist" &&
                activeView.kind !== "reciter"
              ) {
                onNavigate({ kind: "search" });
              }
            }}
            placeholder={
              activeView.kind === "playlist"
                ? t("filterSurahs")
                : activeView.kind === "reciter"
                ? t("filterSurahs")
                : t("searchPlaceholder")
            }
            className="w-full h-10 pl-10 pr-16 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] focus:border-[var(--accent-emerald)] focus:ring-2 focus:ring-[var(--accent-emerald-soft)] outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
          />
          {globalQuery ? (
            <button
              type="button"
              onClick={() => onGlobalQueryChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-[10px] font-medium text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Right: Quick Status + Settings + Window Controls */}
      <div className="flex items-center gap-1.5 no-drag">
        {offlineMode && (
          <button
            type="button"
            onClick={onToggleOfflineMode}
            title="Offline Mode is ON (click to reconnect)"
            className="h-8 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer bg-[var(--accent-gold-soft)] border-[var(--accent-gold)]/45 text-[var(--accent-gold)]"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t("offlineMode")}</span>
          </button>
        )}

        {installingUpdate && (
          <button
            type="button"
            onClick={onOpenUpdateDialog}
            title="Downloading app update"
            aria-label="Downloading app update"
            className="h-8 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)]"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="tabular-nums">
              {updateDownloadPct !== null ? `${updateDownloadPct}%` : "Updating..."}
            </span>
          </button>
        )}

        {activeDownloadsCount > 0 && (
          <button
            type="button"
            onClick={() => onNavigate({ kind: "downloads" })}
            title="Active Downloads"
            aria-label="Active Downloads"
            className="h-8 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="tabular-nums">{activeDownloadsCount}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          title={hasAvailableUpdate ? `${t("settings")} (Update available)` : t("settings")}
          aria-label={hasAvailableUpdate ? `${t("settings")} (Update available)` : t("settings")}
          className="relative w-8 h-8 rounded-full border bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          {hasAvailableUpdate && !installingUpdate && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--accent-emerald)] ring-2 ring-[var(--bg-canvas)]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-pressed={rightPanelOpen}
          title={t("togglePanel")}
          aria-label={t("togglePanel")}
          className={`hidden md:flex w-8 h-8 rounded-full border items-center justify-center transition-colors cursor-pointer ${
            rightPanelOpen
              ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/50 text-[var(--accent-emerald)]"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        {isDesktop && (
          <div className="flex items-center gap-0.5 ml-2 pl-2 border-l border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleMinimize}
              aria-label="Minimize"
              className="w-8 h-8 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleMaximize}
              aria-label="Maximize"
              className="w-8 h-8 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleClose}
              title="Close"
              aria-label="Close"
              className="w-8 h-8 rounded-lg hover:bg-rose-500/20 flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
