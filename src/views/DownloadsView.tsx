import React, { useMemo } from "react";
import { Download, Loader2, Play, Trash2, XCircle } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { toTrackRef } from "../services/mp3quran";
import {
  DownloadedTrack,
  DownloadProgressEvent,
  Reciter,
  TrackRef,
} from "../types";
import { useI18n } from "../i18n";

interface DownloadsViewProps {
  downloads: DownloadedTrack[];
  reciters: Reciter[];
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  onCancelAll: () => void;
  onPlayQueue: (queue: TrackRef[], startIndex: number) => void;
  onOpenReciter: (reciterId: number, moshafId: number) => void;
  onDeleteDownload: (trackKey: string) => void;
  onDeleteMoshafDownloads: (reciterId: number, moshafId: number) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  downloads,
  reciters,
  downloadProgressMap,
  onCancelAll,
  onPlayQueue,
  onOpenReciter,
  onDeleteDownload,
  onDeleteMoshafDownloads,
}) => {
  const reciterMap = useMemo(
    () => new Map(reciters.map((r) => [r.id, r])),
    [reciters]
  );

  const activeItems = Array.from(downloadProgressMap.values()).filter(
    (p) => p.status === "queued" || p.status === "downloading"
  );

  const groupedByMoshaf = useMemo(() => {
    const groups = new Map<
      string,
      {
        reciterId: number;
        moshafId: number;
        reciterName: string;
        moshafName: string;
        items: DownloadedTrack[];
        totalBytes: number;
        tracks: TrackRef[];
      }
    >();

    for (const d of downloads) {
      const key = `${d.reciterId}:${d.moshafId}`;
      const rec = reciterMap.get(d.reciterId);
      const moshaf = rec?.moshaf.find((m) => m.id === d.moshafId);
      let g = groups.get(key);
      if (!g) {
        g = {
          reciterId: d.reciterId,
          moshafId: d.moshafId,
          reciterName: rec?.name ?? `Reciter #${d.reciterId}`,
          moshafName: moshaf?.name ?? `Recitation #${d.moshafId}`,
          items: [],
          totalBytes: 0,
          tracks: [],
        };
        groups.set(key, g);
      }
      g.items.push(d);
      g.totalBytes += d.sizeBytes;
      if (rec && moshaf) {
        g.tracks.push(toTrackRef(rec, moshaf, d.surahNumber));
      }
    }
    for (const g of groups.values()) {
      g.items.sort((a, b) => a.surahNumber - b.surahNumber);
      g.tracks.sort((a, b) => a.surahNumber - b.surahNumber);
    }
    return Array.from(groups.values());
  }, [downloads, reciterMap]);

  const totalStorage = downloads.reduce((acc, d) => acc + d.sizeBytes, 0);
  const { t } = useI18n();

  return (
    <div className="p-6 md:p-8 space-y-8 pb-16">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {t("offlineDownloads")}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
            {downloads.length} {t("surahsStored")} · {formatBytes(totalStorage)}
          </p>
        </div>

        {activeItems.length > 0 && (
          <button
            type="button"
            onClick={onCancelAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-semibold text-amber-400 cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            {t("cancelActive")} ({activeItems.length})
          </button>
        )}
      </div>

      {/* Active Queue */}
      {activeItems.length > 0 && (
        <section className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-emerald)]">
            <Loader2 className="w-4 h-4 animate-spin" />
            Downloading {activeItems.length} surah(s)...
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {activeItems.slice(0, 12).map((item) => {
              const pct =
                item.totalBytes && item.totalBytes > 0
                  ? Math.round((item.downloadedBytes / item.totalBytes) * 100)
                  : 0;
              return (
                <div key={item.trackKey} className="space-y-1">
                  <div className="flex justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>{item.trackKey}</span>
                    <span>{item.status === "queued" ? "Queued" : `${pct}%`}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-emerald)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Downloaded Collections */}
      {groupedByMoshaf.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center mx-auto">
            <Download className="w-6 h-6" />
          </div>
          <div className="text-sm font-medium text-[var(--text-secondary)]">
            No offline surahs yet
          </div>
          <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            Download individual surahs, playlists, or an entire reciter's 114 surahs for offline listening.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByMoshaf.map((g) => (
            <div
              key={`${g.reciterId}:${g.moshafId}`}
              className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-4"
            >
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenReciter(g.reciterId, g.moshafId)}
                    className="text-base font-bold text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    {g.reciterName}
                  </button>
                  <div className="text-xs text-[var(--text-muted)] tabular-nums">
                    {g.moshafName} · {g.items.length} Surahs ·{" "}
                    {formatBytes(g.totalBytes)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {g.tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onPlayQueue(g.tracks, 0)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--accent-emerald)] text-[#04110b] text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play Offline
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onDeleteMoshafDownloads(g.reciterId, g.moshafId)
                    }
                    className="p-2 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                    title="Delete all downloaded surahs for this recitation"
                    aria-label="Delete all downloaded surahs for this recitation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {g.items.map((item) => {
                  const surah = SURAH_BY_NUMBER.get(item.surahNumber);
                  const trackIdx = g.tracks.findIndex(
                    (t) => t.surahNumber === item.surahNumber
                  );
                  return (
                    <div
                      key={item.trackKey}
                      className="group flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          trackIdx >= 0 && onPlayQueue(g.tracks, trackIdx)
                        }
                        className="truncate text-left text-[var(--text-primary)] hover:text-[var(--accent-emerald)] cursor-pointer tabular-nums"
                      >
                        {item.surahNumber}. {surah?.transliteration ?? "Surah"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDownload(item.trackKey)}
                        aria-label={`Remove ${surah?.transliteration ?? "surah"}`}
                        className="text-[var(--text-muted)] hover:text-rose-400 opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
