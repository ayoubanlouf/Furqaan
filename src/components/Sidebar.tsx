import React, { useState } from "react";
import { Download, Heart, Library, ListMusic, Plus } from "lucide-react";
import { Playlist, Reciter, ViewPage } from "../types";
import { ReciterCover } from "./ReciterCover";

interface SidebarProps {
  activeView: ViewPage;
  onNavigate: (view: ViewPage) => void;
  playlists: Playlist[];
  favoriteReciters: Reciter[];
  likedTracksCount: number;
  downloadsCount: number;
  onOpenCreatePlaylist: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  playlists,
  favoriteReciters,
  likedTracksCount,
  downloadsCount,
  onOpenCreatePlaylist,
}) => {
  const [filter, setFilter] = useState<"all" | "playlists" | "reciters">("all");

  return (
    <aside className="w-[260px] shrink-0 h-full bento-panel flex flex-col overflow-hidden select-none">
      {/* Your Library Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "library" })}
          className="flex items-center gap-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Library className="w-5 h-5" />
          <span className="text-sm font-bold tracking-tight">Your Library</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          title="Create Playlist"
          aria-label="Create Playlist"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create</span>
        </button>
      </div>

      {/* Library Filter Chips */}
      <div className="px-4 pb-3 flex items-center gap-1.5">
        {(
          [
            { id: "all", label: "All" },
            { id: "playlists", label: "Playlists" },
            { id: "reciters", label: "Reciters" },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              filter === chip.id
                ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Scrollable Library Items */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
        {/* Pinned: Liked Surahs */}
        {filter !== "reciters" && (
          <button
            type="button"
            onClick={() => onNavigate({ kind: "library" })}
            className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
              activeView.kind === "library"
                ? "bg-[var(--bg-hover)]"
                : "hover:bg-white/[0.04]"
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/30 to-teal-900/60 border border-emerald-400/20 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-[var(--accent-emerald)] fill-current" />
            </div>
            <div className="min-w-0 text-left">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                Liked Surahs
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                {likedTracksCount} {likedTracksCount === 1 ? "surah" : "surahs"}
              </div>
            </div>
          </button>
        )}

        {/* Pinned: Offline Downloads */}
        {filter !== "reciters" && (
          <button
            type="button"
            onClick={() => onNavigate({ kind: "downloads" })}
            className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
              activeView.kind === "downloads"
                ? "bg-[var(--bg-hover)]"
                : "hover:bg-white/[0.04]"
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500/25 to-stone-900/70 border border-amber-400/20 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 text-[var(--accent-gold)]" />
            </div>
            <div className="min-w-0 text-left">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                Offline Library
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                {downloadsCount} downloaded
              </div>
            </div>
          </button>
        )}

        {/* User Playlists */}
        {filter !== "reciters" &&
          playlists.map((pl) => {
            const isActive =
              activeView.kind === "playlist" && activeView.playlistId === pl.id;
            const firstTrack = pl.tracks[0];
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() =>
                  onNavigate({ kind: "playlist", playlistId: pl.id })
                }
                className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
                  isActive ? "bg-[var(--bg-hover)]" : "hover:bg-white/[0.04]"
                }`}
              >
                {firstTrack ? (
                  <ReciterCover
                    reciterId={firstTrack.reciterId}
                    reciterName={firstTrack.reciterName}
                    size="sm"
                    rounded="xl"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <ListMusic className="w-4 h-4 text-[var(--text-muted)]" />
                  </div>
                )}
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {pl.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] tabular-nums">
                    Playlist · {pl.tracks.length}
                  </div>
                </div>
              </button>
            );
          })}

        {/* Followed Reciters */}
        {filter !== "playlists" &&
          favoriteReciters.map((r) => {
            const isActive =
              activeView.kind === "reciter" && activeView.reciterId === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onNavigate({ kind: "reciter", reciterId: r.id })}
                className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
                  isActive ? "bg-[var(--bg-hover)]" : "hover:bg-white/[0.04]"
                }`}
              >
                <ReciterCover
                  reciterId={r.id}
                  reciterName={r.name}
                  reciterNameAr={r.nameAr}
                  size="sm"
                  rounded="full"
                />
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {r.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Reciter · {r.maxSurahs} Surahs
                  </div>
                </div>
              </button>
            );
          })}
      </div>
    </aside>
  );
};
