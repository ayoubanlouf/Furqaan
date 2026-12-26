import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { DownloadProgressEvent, Playlist, TrackRef } from "../types";
import { ReciterCover } from "./ReciterCover";

interface TrackRowProps {
  track: TrackRef;
  index?: number;
  subtitle?: string;
  showCover?: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  isDownloaded: boolean;
  downloadProgress?: DownloadProgressEvent;
  playlists: Playlist[];
  onPlay: () => void;
  onToggleLike: () => void;
  onDownload: () => void;
  onDeleteDownload?: () => void;
  onAddToPlaylist: (playlistId: string) => void;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  subtitle,
  showCover = false,
  isCurrent,
  isPlaying,
  isLiked,
  isDownloaded,
  downloadProgress,
  playlists,
  onPlay,
  onToggleLike,
  onDownload,
  onDeleteDownload,
  onAddToPlaylist,
  onRemoveFromPlaylist,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const surah = SURAH_BY_NUMBER.get(track.surahNumber);
  if (!surah) return null;

  const isDownloading =
    downloadProgress?.status === "queued" ||
    downloadProgress?.status === "downloading";

  const pct =
    downloadProgress?.totalBytes && downloadProgress.totalBytes > 0
      ? Math.round(
          (downloadProgress.downloadedBytes / downloadProgress.totalBytes) * 100
        )
      : null;

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuOpen((o) => !o);
      }}
      className={`group flex items-center gap-3.5 px-3 py-2 rounded-xl transition-colors ${
        isCurrent
          ? "bg-[var(--accent-emerald-soft)]"
          : "hover:bg-white/[0.045]"
      }`}
    >
      {/* Index / Play button */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Play Surah ${surah.transliteration}`}
        className="w-7 h-7 flex items-center justify-center shrink-0 rounded-lg cursor-pointer"
      >
        <span
          className={`text-xs tabular-nums group-hover:hidden flex items-center justify-center ${
            isCurrent
              ? "text-[var(--accent-emerald)] font-bold"
              : "text-[var(--text-muted)]"
          }`}
        >
          {isCurrent && isPlaying ? (
            <span className="inline-flex items-end gap-[2px] h-3.5" aria-label="Playing">
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
            </span>
          ) : (
            index ?? surah.number
          )}
        </span>
        <span className="hidden group-hover:flex items-center justify-center text-[var(--text-primary)]">
          {isCurrent && isPlaying ? (
            <Pause className="w-4 h-4 fill-current text-[var(--accent-emerald)]" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </span>
      </button>

      {/* Optional Reciter Cover Thumbnail (essential in Playlists & Liked) */}
      {showCover && (
        <ReciterCover
          reciterId={track.reciterId}
          reciterName={track.reciterName}
          size="xs"
          rounded="lg"
        />
      )}

      {/* Surah Title + Subtitle */}
      <div className="min-w-0 flex-1 cursor-pointer" onClick={onPlay}>
        <div className="flex items-center gap-2.5">
          <span
            className={`text-sm font-semibold truncate ${
              isCurrent
                ? "text-[var(--accent-emerald)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            {surah.number}. {surah.transliteration}
          </span>
          <span className="font-arabic text-base text-[var(--text-secondary)] shrink-0">
            {surah.nameAr}
          </span>
        </div>
        <div className="text-xs text-[var(--text-muted)] truncate">
          {subtitle ??
            `${surah.nameEn} · ${surah.ayahCount} Ayahs · ${surah.revelationType}`}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0 relative">
        {isDownloaded ? (
          <button
            type="button"
            onClick={onDeleteDownload}
            title="Downloaded offline (click to remove)"
            aria-label="Downloaded offline"
            className="p-2 rounded-lg text-[var(--accent-emerald)] hover:bg-white/[0.06] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
        ) : isDownloading ? (
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--accent-emerald)] tabular-nums"
            title="Downloading..."
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {pct !== null ? `${pct}%` : ""}
          </span>
        ) : (
          <button
            type="button"
            onClick={onDownload}
            title="Download surah for offline play"
            aria-label={`Download ${surah.transliteration}`}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] opacity-70 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLike}
          aria-label={isLiked ? "Unlike surah" : "Like surah"}
          className={`p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer ${
            isLiked
              ? "text-[var(--accent-emerald)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-70 group-hover:opacity-100"
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
        </button>

        {/* Add to Playlist / Context Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="Add to playlist"
            aria-label="Add to playlist"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] opacity-70 group-hover:opacity-100 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute right-0 top-9 w-52 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl z-40"
            >
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Add to playlist
              </div>
              {playlists.length === 0 ? (
                <div className="px-3 py-2 text-xs text-[var(--text-muted)]">
                  Create a playlist first
                </div>
              ) : (
                playlists.map((pl) => {
                  const alreadyIn = pl.tracks.some(
                    (t) => t.trackKey === track.trackKey
                  );
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddToPlaylist(pl.id);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">{pl.name}</span>
                      {alreadyIn && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={onRemoveFromPlaylist}
            title="Remove from playlist"
            aria-label="Remove from playlist"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-white/[0.06] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
