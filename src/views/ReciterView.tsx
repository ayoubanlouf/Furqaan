import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { SURAHS } from "../data/surahs";
import { makeTrackKey, toTrackRef } from "../services/mp3quran";
import {
  DownloadProgressEvent,
  Playlist,
  Reciter,
  TrackRef,
} from "../types";
import { TrackRow } from "../components/TrackRow";

interface ReciterViewProps {
  reciter: Reciter;
  initialMoshafId?: number;
  isFavoriteReciter: boolean;
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  playlists: Playlist[];
  currentTrackKey: string | null;
  isPlaying: boolean;
  onToggleFavoriteReciter: () => void;
  onPlayQueue: (queue: TrackRef[], startIndex: number) => void;
  onToggleFavoriteTrack: (track: TrackRef) => void;
  onDownloadTracks: (tracks: TrackRef[]) => void;
  onDeleteDownload: (trackKey: string) => void;
  onDeleteMoshafDownloads: (reciterId: number, moshafId: number) => void;
  onCancelDownloads: () => void;
  onAddToPlaylist: (playlistId: string, track: TrackRef) => void;
}

export const ReciterView: React.FC<ReciterViewProps> = ({
  reciter,
  initialMoshafId,
  isFavoriteReciter,
  favoriteTrackKeys,
  downloadedTrackKeys,
  downloadProgressMap,
  playlists,
  currentTrackKey,
  isPlaying,
  onToggleFavoriteReciter,
  onPlayQueue,
  onToggleFavoriteTrack,
  onDownloadTracks,
  onDeleteDownload,
  onDeleteMoshafDownloads,
  onCancelDownloads,
  onAddToPlaylist,
}) => {
  const [selectedMoshafId, setSelectedMoshafId] = useState<number>(
    initialMoshafId ?? reciter.moshaf[0]?.id ?? 0
  );
  const [surahFilter, setSurahFilter] = useState("");

  useEffect(() => {
    setSelectedMoshafId(initialMoshafId ?? reciter.moshaf[0]?.id ?? 0);
    setSurahFilter("");
  }, [reciter.id, initialMoshafId, reciter.moshaf]);

  const activeMoshaf =
    reciter.moshaf.find((m) => m.id === selectedMoshafId) ?? reciter.moshaf[0];

  const tracks = useMemo(() => {
    if (!activeMoshaf) return [];
    return activeMoshaf.surahList.map((num) =>
      toTrackRef(reciter, activeMoshaf, num)
    );
  }, [activeMoshaf, reciter]);

  const filteredTracks = useMemo(() => {
    const q = surahFilter.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((t) => {
      const s = SURAHS[t.surahNumber - 1];
      if (!s) return false;
      return (
        String(s.number) === q ||
        s.transliteration.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAr.includes(surahFilter.trim())
      );
    });
  }, [surahFilter, tracks]);

  if (!activeMoshaf) return null;

  const downloadedCount = tracks.filter((t) =>
    downloadedTrackKeys.has(t.trackKey)
  ).length;
  const allDownloaded = tracks.length > 0 && downloadedCount === tracks.length;

  const activeBatchCount = tracks.filter((t) => {
    const p = downloadProgressMap.get(t.trackKey);
    return p && (p.status === "queued" || p.status === "downloading");
  }).length;

  return (
    <div className="pb-16">
      {/* Artist / Reciter Hero */}
      <header className="px-6 md:px-8 pt-8 pb-6 bg-gradient-to-b from-[rgba(16,185,129,0.12)] to-transparent border-b border-[var(--border-subtle)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-arabic text-2xl md:text-3xl text-[var(--accent-emerald)]">
              {reciter.nameAr}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {reciter.name}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] tabular-nums">
              {activeMoshaf.surahList.length} Surahs available ·{" "}
              {downloadedCount} downloaded offline
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => onPlayQueue(tracks, 0)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[#04110b] text-sm font-bold cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Play All
            </button>

            {activeBatchCount > 0 ? (
              <button
                type="button"
                onClick={onCancelDownloads}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm font-semibold text-amber-400 cursor-pointer"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                Downloading ({activeBatchCount} left) · Cancel
              </button>
            ) : allDownloaded ? (
              <button
                type="button"
                onClick={() =>
                  onDeleteMoshafDownloads(reciter.id, activeMoshaf.id)
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-emerald-soft)] border border-[rgba(16,185,129,0.3)] text-sm font-semibold text-[var(--accent-emerald)] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                All {tracks.length} Offline
                <Trash2 className="w-3.5 h-3.5 ml-1 opacity-75" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onDownloadTracks(
                    tracks.filter((t) => !downloadedTrackKeys.has(t.trackKey))
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                Download All ({tracks.length - downloadedCount})
              </button>
            )}

            <button
              type="button"
              onClick={onToggleFavoriteReciter}
              aria-label={
                isFavoriteReciter
                  ? "Remove reciter from favorites"
                  : "Follow reciter"
              }
              className={`p-2.5 rounded-full border transition-colors cursor-pointer ${
                isFavoriteReciter
                  ? "bg-[var(--accent-emerald-soft)] border-[rgba(16,185,129,0.35)] text-[var(--accent-emerald)]"
                  : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFavoriteReciter ? "fill-current" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Moshaf / Recitation Selector */}
        {reciter.moshaf.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            {reciter.moshaf.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMoshafId(m.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  m.id === activeMoshaf.id
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                    : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                }`}
              >
                {m.name} ({m.surahList.length})
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Surah Filter + List */}
      <div className="px-6 md:px-8 pt-5 space-y-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={surahFilter}
            onChange={(e) => setSurahFilter(e.target.value)}
            placeholder="Filter surahs by name or number..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-emerald)] outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="space-y-0.5">
          {filteredTracks.map((track) => {
            const fullIdx = tracks.findIndex(
              (t) =>
                t.trackKey ===
                makeTrackKey(reciter.id, activeMoshaf.id, track.surahNumber)
            );
            return (
              <TrackRow
                key={track.trackKey}
                track={track}
                index={track.surahNumber}
                isCurrent={currentTrackKey === track.trackKey}
                isPlaying={isPlaying}
                isLiked={favoriteTrackKeys.has(track.trackKey)}
                isDownloaded={downloadedTrackKeys.has(track.trackKey)}
                downloadProgress={downloadProgressMap.get(track.trackKey)}
                playlists={playlists}
                onPlay={() => onPlayQueue(tracks, fullIdx >= 0 ? fullIdx : 0)}
                onToggleLike={() => onToggleFavoriteTrack(track)}
                onDownload={() => onDownloadTracks([track])}
                onDeleteDownload={() => onDeleteDownload(track.trackKey)}
                onAddToPlaylist={(plId) => onAddToPlaylist(plId, track)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
