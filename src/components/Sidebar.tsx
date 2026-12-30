import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Heart, Library, Pause, Pin, Play, Plus } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { toTrackRef } from "../services/mp3quran";
import { HistoryItem, Playlist, Reciter, TrackRef, ViewPage } from "../types";
import { ContextMenuTarget } from "./ContextMenu";
import { PlaylistMosaicCover, ReciterCover } from "./ReciterCover";
import { useI18n } from "../i18n";

interface SidebarProps {
  width: number;
  activeView: ViewPage;
  onNavigate: (view: ViewPage) => void;
  playlists: Playlist[];
  favoriteReciters: Reciter[];
  favoriteTracks: TrackRef[];
  downloadsCount: number;
  pinnedKeys: Set<string>;
  currentTrack: TrackRef | null;
  isPlaying: boolean;
  history: HistoryItem[];
  onOpenCreatePlaylist: () => void;
  onPlayQueue: (queue: TrackRef[], startIndex: number, startAtSecs?: number) => void;
  onTogglePlayPause: () => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  width,
  activeView,
  onNavigate,
  playlists,
  favoriteReciters,
  favoriteTracks,
  downloadsCount,
  pinnedKeys,
  currentTrack,
  isPlaying,
  history,
  onOpenCreatePlaylist,
  onPlayQueue,
  onTogglePlayPause,
  onOpenContextMenu,
}) => {
  const [filter, setFilter] = useState<"all" | "playlists" | "surahs">("all");
  const { t } = useI18n();

  // Combine playlists & followed reciters (premade playlists), sorted with pinned items on top
  const sortedCollections = useMemo(() => {
    const items: (
      | { kind: "playlist"; key: string; pinned: boolean; playlist: Playlist }
      | { kind: "reciter"; key: string; pinned: boolean; reciter: Reciter }
    )[] = [
      ...playlists.map((pl) => ({
        kind: "playlist" as const,
        key: `pl:${pl.id}`,
        pinned: pinnedKeys.has(`pl:${pl.id}`),
        playlist: pl,
      })),
      ...favoriteReciters.map((r) => ({
        kind: "reciter" as const,
        key: `rec:${r.id}`,
        pinned: pinnedKeys.has(`rec:${r.id}`),
        reciter: r,
      })),
    ];
    return items.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [favoriteReciters, pinnedKeys, playlists]);

  return (
    <aside
      className="shrink-0 h-full bento-panel flex flex-col overflow-hidden select-none"
      style={{
        width: `${width}px`,
        backgroundImage:
          "radial-gradient(ellipse 120% 40% at 15% 0%, var(--accent-emerald-glow-soft) 0%, transparent 70%)",
      }}
    >
      {/* Your Library Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate({ kind: "library", tab: "playlists" })}
          className="flex items-center gap-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Library className="w-5 h-5" />
          <span className="text-sm font-bold tracking-tight">{t("yourLibrary")}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          title={t("createPlaylist")}
          aria-label={t("createPlaylist")}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("create")}</span>
        </button>
      </div>

      {/* Library Filter Chips: All | Playlists | Surahs */}
      <div className="px-4 pb-3 flex items-center gap-1.5">
        {(
          [
            { id: "all", label: t("all") },
            { id: "playlists", label: t("playlists") },
            { id: "surahs", label: t("surahs") },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              filter === chip.id
                ? "bg-[var(--accent-emerald)] text-[var(--accent-contrast)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Scrollable Library Items */}
      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
        {/* Pinned: Liked Surahs (opens directly to Liked Surahs tab!) */}
        <button
          type="button"
          onClick={() => onNavigate({ kind: "library", tab: "liked" })}
          className={`group w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
            activeView.kind === "library" && activeView.tab === "liked"
              ? "bg-[var(--accent-emerald-soft)]"
              : "hover:bg-white/[0.04]"
          }`}
        >
          <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500/25 to-red-600/20 border border-rose-500/25 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 text-rose-400 fill-current group-hover:opacity-0 transition-opacity" />
            {favoriteTracks.length > 0 && (() => {
              const likedSet = new Set(favoriteTracks.map((t) => t.trackKey));
              const isLikedPlaying = Boolean(
                currentTrack && likedSet.has(currentTrack.trackKey)
              );
              return (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isLikedPlaying) {
                      onTogglePlayPause();
                    } else {
                      onPlayQueue(favoriteTracks, 0);
                    }
                  }}
                  className="absolute inset-0 rounded-xl bg-[var(--accent-emerald)] text-[var(--accent-contrast)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {isLikedPlaying && isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </span>
              );
            })()}
          </div>
          <div className="min-w-0 text-start">
            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {t("likedSurahs")}
            </div>
            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {favoriteTracks.length}{" "}
              {favoriteTracks.length === 1 ? t("surahSingular") : t("surahs")}
            </div>
          </div>
        </button>

        {/* Pinned: Offline Library */}
        {filter === "all" && (
          <button
            type="button"
            onClick={() => onNavigate({ kind: "downloads" })}
            className={`w-full flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
              activeView.kind === "downloads"
                ? "bg-[var(--bg-hover)]"
                : "hover:bg-white/[0.04]"
            }`}
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 text-[var(--accent-gold)]" />
            </div>
            <div className="min-w-0 text-left">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {t("offlineLibrary")}
              </div>
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                {downloadsCount} {t("downloaded")}
              </div>
            </div>
          </button>
        )}

        {/* Playlists & Followed Reciters (All / Playlists filter) */}
        {filter !== "surahs" && (
          <AnimatePresence initial={false}>
            {sortedCollections.map((item) => {
              if (item.kind === "playlist") {
                const pl = item.playlist;
                const isActive =
                  activeView.kind === "playlist" &&
                  activeView.playlistId === pl.id;
                return (
                  <motion.button
                    key={item.key}
                    layout
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    type="button"
                    onClick={() =>
                      onNavigate({ kind: "playlist", playlistId: pl.id })
                    }
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onOpenContextMenu(e.clientX, e.clientY, {
                        kind: "playlist",
                        playlist: pl,
                      });
                    }}
                    className={`group w-full flex items-center gap-3 p-2 rounded-xl border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/30"
                        : "border-transparent hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <PlaylistMosaicCover
                        tracks={pl.tracks}
                        sizeClass="w-11 h-11 rounded-xl"
                      />
                      {pl.tracks.length > 0 && (() => {
                        const plSet = new Set(pl.tracks.map((t) => t.trackKey));
                        const isPlActive = Boolean(
                          currentTrack && plSet.has(currentTrack.trackKey)
                        );
                        return (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPlActive) {
                                onTogglePlayPause();
                                return;
                              }
                              const last = history.find((h) => plSet.has(h.trackKey));
                              if (last) {
                                const idx = pl.tracks.findIndex(
                                  (t) => t.trackKey === last.trackKey
                                );
                                if (idx >= 0) {
                                  onPlayQueue(pl.tracks, idx, last.positionSecs);
                                  return;
                                }
                              }
                              onPlayQueue(pl.tracks, 0);
                            }}
                            className="absolute inset-0 rounded-xl bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            {isPlActive && isPlaying ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="flex items-center gap-1.5">
                        {item.pinned && (
                          <Pin className="w-3 h-3 text-[var(--accent-emerald)] shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {pl.name}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] tabular-nums">
                        {t("playlist")} · {pl.tracks.length}{" "}
                        {pl.tracks.length === 1 ? t("surahSingular") : t("surahs")}
                      </div>
                    </div>
                  </motion.button>
                );
              }

              const r = item.reciter;
              const isActive =
                activeView.kind === "reciter" && activeView.reciterId === r.id;
              const primary = r.moshaf[0];
              return (
                <motion.button
                  key={item.key}
                  layout
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  type="button"
                  onClick={() => onNavigate({ kind: "reciter", reciterId: r.id })}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenContextMenu(e.clientX, e.clientY, {
                      kind: "reciter",
                      reciter: r,
                    });
                  }}
                  className={`group w-full flex items-center gap-3 p-2 rounded-xl border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/30"
                      : "border-transparent hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="relative shrink-0">
                    <ReciterCover
                      reciterId={r.id}
                      reciterName={r.name}
                      reciterNameAr={r.nameAr}
                      size="sm"
                      rounded="full"
                    />
                    {primary && (() => {
                      const isRecActive = currentTrack?.reciterId === r.id;
                      return (
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isRecActive) {
                              onTogglePlayPause();
                              return;
                            }
                            const tracks = primary.surahList.map((s) =>
                              toTrackRef(r, primary, s)
                            );
                            const last = history.find(
                              (h) => h.reciterId === r.id && h.moshafId === primary.id
                            );
                            if (last) {
                              const idx = tracks.findIndex(
                                (t) => t.trackKey === last.trackKey
                              );
                              if (idx >= 0) {
                                onPlayQueue(tracks, idx, last.positionSecs);
                                return;
                              }
                            }
                            onPlayQueue(tracks, 0);
                          }}
                          className="absolute inset-0 rounded-full bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          {isRecActive && isPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      {item.pinned && (
                        <Pin className="w-3 h-3 text-[var(--accent-emerald)] shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {r.name}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t("reciter")} · {r.maxSurahs}{" "}
                      {r.maxSurahs === 1 ? t("surahSingular") : t("surahs")}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        )}

        {/* Surahs filter: Liked Surahs quick list */}
        {filter === "surahs" &&
          favoriteTracks.map((t) => {
            const s = SURAH_BY_NUMBER.get(t.surahNumber);
            return (
              <button
                key={t.trackKey}
                type="button"
                onClick={() => onPlayQueue([t], 0)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenContextMenu(e.clientX, e.clientY, {
                    kind: "track",
                    track: t,
                  });
                }}
                className="group w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.04] transition-colors cursor-pointer text-left"
              >
                <ReciterCover
                  reciterId={t.reciterId}
                  reciterName={t.reciterName}
                  size="sm"
                  rounded="xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {s?.number}. {s?.transliteration}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {t.reciterName}
                  </div>
                </div>
              </button>
            );
          })}
      </div>
    </aside>
  );
};
