import React, { useEffect, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Home,
  Minus,
  Palette,
  PanelRight,
  Search,
  Square,
  WifiOff,
  X,
} from "lucide-react";
import { isTauriRuntime } from "../services/tauriBridge";
import { ViewPage } from "../types";

interface TopBarProps {
  canGoBack: boolean;
  canGoForward: boolean;
  activeView: ViewPage;
  globalQuery: string;
  offlineMode: boolean;
  activeDownloadsCount: number;
  rightPanelOpen: boolean;
  onBack: () => void;
  onForward: () => void;
  onNavigate: (view: ViewPage) => void;
  onGlobalQueryChange: (q: string) => void;
  onToggleOfflineMode: () => void;
  onToggleRightPanel: () => void;
  onOpenAppearance: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  canGoBack,
  canGoForward,
  activeView,
  globalQuery,
  offlineMode,
  activeDownloadsCount,
  rightPanelOpen,
  onBack,
  onForward,
  onNavigate,
  onGlobalQueryChange,
  onToggleOfflineMode,
  onToggleRightPanel,
  onOpenAppearance,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inTauri = isTauriRuntime();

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

  const handleHideToTray = () => {
    if (inTauri) getCurrentWindow().hide();
  };

  return (
    <header
      data-tauri-drag-region
      className="h-14 shrink-0 px-3 flex items-center justify-between gap-3 select-none drag-region"
    >
      {/* Left: Brand + History Nav */}
      <div className="flex items-center gap-2.5 no-drag">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="flex items-center gap-2 px-2 py-1 rounded-xl hover:bg-white/[0.05] transition-colors cursor-pointer"
          title="Furqaan"
        >
          <div
            className="w-8 h-8 rounded-xl bg-[var(--accent-emerald-soft)] border flex items-center justify-center transition-colors"
            style={{ borderColor: "var(--accent-emerald)" }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[var(--accent-emerald)]"
            >
              <path
                d="M12 2L14.9 4.9L19 4.9L19.1 9L22 12L19.1 15L19 19.1L14.9 19.1L12 22L9.1 19.1L5 19.1L4.9 15L2 12L4.9 9L5 4.9L9.1 4.9L12 2Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path d="M10 8.5V15.5L16 12L10 8.5Z" fill="currentColor" />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)] hidden sm:inline">
            Furqaan
          </span>
        </button>

        <div className="flex items-center gap-1 ml-1">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Go back"
            className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label="Go forward"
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
          aria-label="Home"
          title="Home"
          className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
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
              if (activeView.kind !== "search") {
                onNavigate({ kind: "search" });
              }
            }}
            onChange={(e) => {
              onGlobalQueryChange(e.target.value);
              if (activeView.kind !== "search") {
                onNavigate({ kind: "search" });
              }
            }}
            placeholder="What surah or reciter do you want to play?"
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

      {/* Right: Quick Controls + Window Controls */}
      <div className="flex items-center gap-1.5 no-drag">
        <button
          type="button"
          onClick={onToggleOfflineMode}
          aria-pressed={offlineMode}
          title="Toggle Offline Mode"
          className={`h-8 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
            offlineMode
              ? "bg-[var(--accent-gold-soft)] border-[rgba(212,168,83,0.38)] text-[var(--accent-gold)]"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Offline</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: "downloads" })}
          title="Offline Downloads"
          aria-label="Offline Downloads"
          className={`h-8 px-2.5 rounded-full border inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            activeView.kind === "downloads"
              ? "bg-[var(--bg-hover)] border-[var(--border-strong)] text-[var(--text-primary)]"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          {activeDownloadsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent-emerald)] text-[#04110b] text-[10px] font-bold tabular-nums">
              {activeDownloadsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAppearance}
          title="Appearance & Themes"
          aria-label="Appearance & Themes"
          className="w-8 h-8 rounded-full border bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
        >
          <Palette className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-pressed={rightPanelOpen}
          title="Toggle Now Playing Panel"
          aria-label="Toggle Now Playing Panel"
          className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
            rightPanelOpen
              ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/50 text-[var(--accent-emerald)]"
              : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        {inTauri && (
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
              onClick={handleHideToTray}
              title="Minimize to System Tray"
              aria-label="Minimize to System Tray"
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
