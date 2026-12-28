import React, { useEffect, useState } from "react";
import { Heart, ListMusic, Plus, Users } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import {
  DownloadProgressEvent,
  Playlist,
  Reciter,
  TrackRef,
} from "../types";
import { ContextMenuTarget } from "../components/ContextMenu";
import { TrackRow } from "../components/TrackRow";
import { useI18n } from "../i18n";

interface LibraryViewProps {
  initialTab?: "playlists" | "reciters" | "liked";
  playlists: Playlist[];
  favoriteReciters: Reciter[];
  favoriteTracks: TrackRef[];
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  currentTrackKey: string | null;
  isPlaying: boolean;
  onOpenPlaylist: (id: string) => void;
  onOpenCreatePlaylist: () => void;
  onOpenReciter: (reciterId: number) => void;
  onPlayQueue: (queue: TrackRef[], startIndex: number) => void;
  onDownloadTracks: (tracks: TrackRef[]) => void;
  onDeleteDownload: (trackKey: string) => void;
  onToggleFavoriteTrack: (track: TrackRef) => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  initialTab,
  playlists,
  favoriteReciters,
  favoriteTracks,
  favoriteTrackKeys,
  downloadedTrackKeys,
  downloadProgressMap,
  currentTrackKey,
  isPlaying,
  onOpenPlaylist,
  onOpenCreatePlaylist,
  onOpenReciter,
  onPlayQueue,
  onDownloadTracks,
  onDeleteDownload,
  onToggleFavoriteTrack,
  onOpenContextMenu,
}) => {
  const [tab, setTab] = useState<"playlists" | "reciters" | "liked">(
    initialTab ?? "playlists"
  );
  const { t } = useI18n();

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="p-6 md:p-8 space-y-6 pb-16">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          {t("yourLibrary")}
        </h1>
        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[var(--accent-contrast)] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t("newPlaylist")}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "playlists", label: `${t("playlists")} (${playlists.length})`, icon: ListMusic },
            { id: "reciters", label: `${t("reciters")} (${favoriteReciters.length})`, icon: Users },
            { id: "liked", label: `${t("likedSurahs")} (${favoriteTracks.length})`, icon: Heart },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-9 shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-1.5 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                  : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "playlists" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-[var(--text-muted)]">
              {t("noPlaylistsYet")}
            </div>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onOpenPlaylist(pl.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenContextMenu(e.clientX, e.clientY, {
                    kind: "playlist",
                    playlist: pl,
                  });
                }}
                className="p-5 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer space-y-2"
              >
                <div className="w-11 h-11 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
                  <ListMusic className="w-5 h-5" />
                </div>
                <div className="text-base font-bold text-[var(--text-primary)] truncate">
                  {pl.name}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums">
                  {pl.tracks.length} {pl.tracks.length === 1 ? "Surah" : "Surahs"}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === "reciters" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {favoriteReciters.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-[var(--text-muted)]">
              No favorite reciters yet. Follow any reciter from their profile page.
            </div>
          ) : (
            favoriteReciters.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenReciter(r.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenContextMenu(e.clientX, e.clientY, {
                    kind: "reciter",
                    reciter: r,
                  });
                }}
                className="p-4 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer space-y-2"
              >
                <div className="font-arabic text-lg text-[var(--accent-emerald)] truncate">
                  {r.nameAr}
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {r.name}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums">
                  {r.maxSurahs} Surahs
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === "liked" && (
        <div className="space-y-0.5">
          {favoriteTracks.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              No liked surahs yet. Tap the heart on any surah to save it here.
            </div>
          ) : (
            favoriteTracks.map((track, idx) => {
              const surah = SURAH_BY_NUMBER.get(track.surahNumber);
              return (
                <TrackRow
                  key={track.trackKey}
                  track={track}
                  index={idx + 1}
                  showCover
                  subtitle={`${track.reciterName} · ${track.moshafName}${
                    surah ? ` · ${surah.nameEn}` : ""
                  }`}
                  isCurrent={currentTrackKey === track.trackKey}
                  isPlaying={isPlaying}
                  isLiked={favoriteTrackKeys.has(track.trackKey)}
                  isDownloaded={downloadedTrackKeys.has(track.trackKey)}
                  downloadProgress={downloadProgressMap.get(track.trackKey)}
                  onPlay={() => onPlayQueue(favoriteTracks, idx)}
                  onToggleLike={() => onToggleFavoriteTrack(track)}
                  onDownload={() => onDownloadTracks([track])}
                  onDeleteDownload={() => onDeleteDownload(track.trackKey)}
                  onOpenContextMenu={onOpenContextMenu}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
