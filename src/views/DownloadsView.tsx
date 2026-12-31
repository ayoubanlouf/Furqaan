import React, { useMemo, useState } from "react";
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
  const [pendingDelete, setPendingDelete] = useState<
    | { type: "moshaf"; reciterId: number; moshafId: number; label: string }
    | { type: "track"; trackKey: string; label: string }
    | null
  >(null);

  const reciterMap = useMemo(
    () => new Map(reciters.map((r) => [r.id, r])),
    [reciters]
  );

  const activeItems = Array.from(downloadProgressMap.values())
    .filter((p) => p.status === "queued" || p.status === "downloading")
    .sort((a, b) => (a.status === "downloading" ? -1 : b.status === "downloading" ? 1 : 0));

  const errorItems = Array.from(downloadProgressMap.values()).filter(
    (p) => p.status === "error"
  );

  const formatTrackLabel = (trackKey: string) => {
    const [recIdStr, , surahStr] = trackKey.split(":");
    const rec = reciterMap.get(Number(recIdStr));
    const surah = SURAH_BY_NUMBER.get(Number(surahStr));
    const surahLabel = surah ? `${surah.number}. ${surah.transliteration}` : `Surah ${surahStr}`;
    return rec ? `${surahLabel} · ${rec.name}` : surahLabel;
  };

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
                  <div className="flex justify-between text-xs text-[var(--text-secondary)] tabular-nums gap-2">
                    <span className="truncate">{formatTrackLabel(item.trackKey)}</span>
                    <span className="shrink-0">{item.status === "queued" ? "Queued" : `${pct}%`}</span>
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

      {/* Failed Downloads */}
      {errorItems.length > 0 && (
        <section className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/30 space-y-2">
          <div className="text-xs font-semibold text-rose-400">
            {errorItems.length} download(s) failed
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {errorItems.slice(0, 10).map((item) => (
              <div key={item.trackKey} className="flex justify-between text-xs text-[var(--text-secondary)] gap-2">
                <span className="truncate">{formatTrackLabel(item.trackKey)}</span>
                <span className="text-rose-400 shrink-0">{item.error || "Error"}</span>
              </div>
            ))}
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
              onClick={() => onOpenReciter(g.reciterId, g.moshafId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenReciter(g.reciterId, g.moshafId);
                }
              }}
              className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors space-y-4 cursor-pointer"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-base font-bold text-[var(--text-primary)] truncate">
                    {g.reciterName}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                    {g.moshafName} · {g.items.length}{" "}
                    {g.items.length === 1 ? "Surah" : "Surahs"} ·{" "}
                    {formatBytes(g.totalBytes)}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {g.tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayQueue(g.tracks, 0);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--accent-emerald)] text-[#04110b] text-xs font-bold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play Offline
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDelete({
                        type: "moshaf",
                        reciterId: g.reciterId,
                        moshafId: g.moshafId,
                        label: `${g.reciterName} (${g.items.length} ${
                          g.items.length === 1 ? "Surah" : "Surahs"
                        })`,
                      });
                    }}
                    className="p-2 rounded-full bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                    title="Delete all downloaded surahs for this recitation"
                    aria-label="Delete all downloaded surahs for this recitation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {g.items.map((item) => {
                  const surah = SURAH_BY_NUMBER.get(item.surahNumber);
                  const surahLabel = `${item.surahNumber}. ${surah?.transliteration ?? "Surah"}`;
                  return (
                    <div
                      key={item.trackKey}
                      className="group inline-flex items-center gap-2 max-w-full px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                    >
                      <span className="truncate text-left text-[var(--text-primary)] tabular-nums">
                        {surahLabel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete({
                            type: "track",
                            trackKey: item.trackKey,
                            label: `${surahLabel} (${g.reciterName})`,
                          });
                        }}
                        aria-label={`Remove ${surah?.transliteration ?? "surah"}`}
                        className="text-[var(--text-muted)] hover:text-rose-400 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer shrink-0 p-0.5"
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

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm delete download"
            className="w-full max-w-sm rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Delete offline download?
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Remove <span className="font-semibold text-[var(--text-primary)]">{pendingDelete.label}</span> from offline storage?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingDelete.type === "moshaf") {
                    onDeleteMoshafDownloads(
                      pendingDelete.reciterId,
                      pendingDelete.moshafId
                    );
                  } else {
                    onDeleteDownload(pendingDelete.trackKey);
                  }
                  setPendingDelete(null);
                }}
                className="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
