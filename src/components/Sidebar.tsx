import React from "react";
import {
  Download,
  Home,
  Library,
  ListMusic,
  Plus,
  Search,
  WifiOff,
} from "lucide-react";
import { Playlist, ViewPage } from "../types";

interface SidebarProps {
  activeView: ViewPage;
  onNavigate: (view: ViewPage) => void;
  playlists: Playlist[];
  activeDownloadsCount: number;
  offlineMode: boolean;
  onToggleOfflineMode: () => void;
  onOpenCreatePlaylist: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  playlists,
  activeDownloadsCount,
  offlineMode,
  onToggleOfflineMode,
  onOpenCreatePlaylist,
}) => {
  const navBtnClass = (isActive: boolean) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
      isActive
        ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[rgba(255,255,255,0.04)]"
    }`;

  return (
    <aside className="w-[248px] shrink-0 h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col select-none">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-emerald-soft)] border border-[rgba(16,185,129,0.3)] flex items-center justify-center">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[var(--accent-emerald)]"
            >
              <path
                d="M12 2L14.9 4.9L19 4.9L19.1 9L22 12L19.1 15L19 19.1L14.9 19.1L12 22L9.1 19.1L5 19.1L4.9 15L2 12L4.9 9L5 4.9L9.1 4.9L12 2Z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M10 8.5V15.5L16 12L10 8.5Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="text-left">
            <div className="text-base font-bold tracking-tight text-[var(--text-primary)] leading-none">
              Furqaan
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Quran Audio
            </div>
          </div>
        </button>
      </div>

      {/* Main Navigation */}
      <nav aria-label="Primary" className="px-3 space-y-1">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "home" })}
          className={navBtnClass(activeView.kind === "home")}
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: "search" })}
          className={navBtnClass(activeView.kind === "search")}
        >
          <Search className="w-4 h-4 shrink-0" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: "library" })}
          className={navBtnClass(activeView.kind === "library")}
        >
          <Library className="w-4 h-4 shrink-0" />
          <span>Your Library</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ kind: "downloads" })}
          className={navBtnClass(activeView.kind === "downloads")}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="flex-1 text-left">Downloads</span>
          {activeDownloadsCount > 0 && (
            <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] tabular-nums">
              {activeDownloadsCount}
            </span>
          )}
        </button>
      </nav>

      {/* Offline Mode Toggle */}
      <div className="px-3 mt-4">
        <button
          type="button"
          onClick={onToggleOfflineMode}
          aria-pressed={offlineMode}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            offlineMode
              ? "bg-[var(--accent-gold-soft)] border-[rgba(212,168,83,0.35)] text-[var(--accent-gold)]"
              : "bg-[rgba(255,255,255,0.02)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <span className="flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            Offline Mode
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider">
            {offlineMode ? "On" : "Off"}
          </span>
        </button>
      </div>

      {/* Playlists Section */}
      <div className="mt-5 px-3 flex items-center justify-between">
        <span className="px-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Playlists
        </span>
        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          title="Create Playlist"
          aria-label="Create Playlist"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-1.5 px-3 flex-1 overflow-y-auto space-y-0.5 pb-4">
        {playlists.length === 0 ? (
          <p className="px-2 py-3 text-xs text-[var(--text-muted)]">
            No playlists yet. Create one to organize your favorite surahs.
          </p>
        ) : (
          playlists.map((pl) => {
            const isActive =
              activeView.kind === "playlist" && activeView.playlistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => onNavigate({ kind: "playlist", playlistId: pl.id })}
                className={navBtnClass(isActive)}
              >
                <ListMusic className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate flex-1 text-left">{pl.name}</span>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {pl.tracks.length}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
