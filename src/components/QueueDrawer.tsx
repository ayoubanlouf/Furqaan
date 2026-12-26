import React from "react";
import { X } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { TrackRef } from "../types";

interface QueueDrawerProps {
  open: boolean;
  queue: TrackRef[];
  queueIndex: number;
  onClose: () => void;
  onPlayAt: (index: number) => void;
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  open,
  queue,
  queueIndex,
  onClose,
  onPlayAt,
}) => {
  if (!open) return null;

  return (
    <aside className="w-[300px] shrink-0 h-full bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] flex flex-col">
      <div className="px-4 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">
          Playback Queue ({queue.length})
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close queue"
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {queue.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            Queue is empty.
          </div>
        ) : (
          queue.map((t, idx) => {
            const surah = SURAH_BY_NUMBER.get(t.surahNumber);
            const active = idx === queueIndex;
            return (
              <button
                key={`${t.trackKey}-${idx}`}
                type="button"
                onClick={() => onPlayAt(idx)}
                className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                    : "hover:bg-[var(--bg-hover)] text-[var(--text-primary)]"
                }`}
              >
                <span className="text-xs tabular-nums text-[var(--text-muted)] w-6">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">
                    {surah?.transliteration ?? `Surah ${t.surahNumber}`}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate">
                    {t.reciterName}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
