import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Download,
  Heart,
  ListOrdered,
  Loader2,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import {
  AudioPlayerState,
  formatTime,
  SleepTimerMode,
} from "../hooks/useAudioPlayer";
import { Reciter, TrackRef } from "../types";
import { ContextMenuTarget } from "./ContextMenu";
import { ReciterCover } from "./ReciterCover";
import { useI18n } from "../i18n";

interface MobileMiniPlayerProps {
  player: AudioPlayerState;
  isCurrentLiked: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
  onToggleLike: (track: TrackRef) => void;
}

export const MobileMiniPlayer: React.FC<MobileMiniPlayerProps> = ({
  player,
  isCurrentLiked,
  onExpand,
  onTogglePlay,
  onToggleLike,
}) => {
  const { lang } = useI18n();
  const track = player.currentTrack;
  const surah = track ? SURAH_BY_NUMBER.get(track.surahNumber) : null;
  if (!track || !surah) return null;

  const progressPct =
    player.duration > 0
      ? Math.min(100, (player.currentTime / player.duration) * 100)
      : 0;

  return (
    <div
      className="rounded-xl overflow-hidden backdrop-blur-2xl border border-[var(--border-strong)] shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
      style={{
        background:
          "linear-gradient(125deg, color-mix(in srgb, var(--accent-emerald) 26%, transparent) 0%, color-mix(in srgb, var(--bg-elevated) 58%, transparent) 55%, color-mix(in srgb, var(--accent-emerald) 14%, transparent) 100%)",
      }}
    >
      <div
        onClick={onExpand}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onExpand();
        }}
        className="px-2.5 pt-2 pb-1.5 flex items-center gap-2.5 cursor-pointer"
      >
        <ReciterCover
          reciterId={track.reciterId}
          reciterName={track.reciterName}
          size="xs"
          rounded="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
            {surah.number}. {lang === "ar" ? surah.nameAr : surah.transliteration}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] truncate">
            {track.reciterName}
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(track);
          }}
          aria-label="Like surah"
          className={`p-1.5 rounded-full cursor-pointer transition-colors ${
            isCurrentLiked
              ? "text-[var(--accent-emerald)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isCurrentLiked ? "fill-current" : ""}`} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          aria-label={player.isPlaying ? "Pause" : "Play"}
          className="w-8 h-8 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
        >
          {player.isBuffering ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : player.isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>
      </div>
      <div dir="ltr" className="px-2.5 pb-1.5">
        <div className="h-[2.5px] w-full rounded-full bg-[var(--text-primary)]/12 overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-emerald)] transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};

interface MobileNowPlayingSheetProps {
  open: boolean;
  player: AudioPlayerState;
  reciter: Reciter | null;
  isLiked: boolean;
  isDownloaded: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (secs: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSetSleepTimer: (mode: SleepTimerMode) => void;
  onToggleLike: (track: TrackRef) => void;
  onDownloadTrack: (track: TrackRef) => void;
  onOpenReciter: (reciterId: number, moshafId: number) => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
  onPlayAt: (idx: number) => void;
  onMoveQueueItem: (fromIdx: number, toIdx: number) => void;
  onRemoveQueueItem: (idx: number) => void;
  onClearQueue: () => void;
}

export const MobileNowPlayingSheet: React.FC<MobileNowPlayingSheetProps> = ({
  open,
  player,
  reciter,
  isLiked,
  isDownloaded,
  onClose,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onSetSleepTimer,
  onToggleLike,
  onDownloadTrack,
  onOpenReciter,
  onOpenContextMenu,
  onPlayAt,
  onMoveQueueItem,
  onRemoveQueueItem,
  onClearQueue,
}) => {
  const [tab, setTab] = useState<"now" | "queue">("now");
  const { lang, t } = useI18n();
  const track = player.currentTrack;
  const surah = track ? SURAH_BY_NUMBER.get(track.surahNumber) : null;

  const progressPct =
    player.duration > 0
      ? Math.min(100, (player.currentTime / player.duration) * 100)
      : 0;

  return (
    <AnimatePresence>
      {open && track && surah && (
        <motion.div
          key="mobile-now-playing-sheet"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 32, stiffness: 340 }}
          drag={tab === "now" ? "y" : false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.45 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 90 || info.velocity.y > 450) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 bg-[var(--bg-canvas)] flex flex-col overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 95% 50% at 50% 0%, var(--accent-emerald-glow) 0%, transparent 72%)",
          }}
        >
          {/* Top Drag Handle + Sheet Header */}
          <div className="pt-2 flex justify-center shrink-0">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          <div className="h-13 px-4 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimize player"
              className="p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronDown className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-1 bg-[var(--bg-surface)] p-1 rounded-full border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setTab("now")}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  tab === "now"
                    ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {t("nowPlaying")}
              </button>
              <button
                type="button"
                onClick={() => setTab("queue")}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                  tab === "queue"
                    ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <ListOrdered className="w-3 h-3" />
                {t("queue")} ({player.queue.length})
              </button>
            </div>

            <button
              type="button"
              aria-label="Track options"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onOpenContextMenu(rect.left - 180, rect.bottom + 6, {
                  kind: "track",
                  track,
                });
              }}
              className="p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>

          {tab === "now" ? (
            <div className="flex-1 overflow-y-auto px-6 pb-8 pt-2 flex flex-col justify-center gap-6 max-w-md w-full mx-auto">
              {/* Cover Art */}
              <div className="relative mx-auto w-full max-w-[320px]">
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 rounded-3xl blur-2xl opacity-40 pointer-events-none"
                  style={{ background: "var(--accent-emerald-glow)" }}
                />
                <ReciterCover
                  reciterId={track.reciterId}
                  reciterName={track.reciterName}
                  reciterNameAr={reciter?.nameAr}
                  surahNumber={track.surahNumber}
                  size="xl"
                  rounded="2xl"
                />
              </div>

              {/* Surah & Reciter Info + Like/Download */}
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-xl font-extrabold text-[var(--text-primary)] truncate">
                      {surah.number}. {lang === "ar" ? surah.nameAr : surah.transliteration}
                    </h2>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-[var(--text-secondary)]">
                      {lang !== "ar" && (
                        <span className="font-arabic text-sm text-[var(--accent-emerald)]">
                          {surah.nameAr}
                        </span>
                      )}
                      <span>· {surah.nameEn}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleLike(track)}
                      aria-label="Like surah"
                      className={`p-2 rounded-full cursor-pointer ${
                        isLiked
                          ? "text-[var(--accent-emerald)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`} />
                    </button>
                    {isDownloaded ? (
                      <span className="p-2 text-[var(--accent-emerald)]">
                        <CheckCircle2 className="w-5 h-5" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDownloadTrack(track)}
                        aria-label="Download surah"
                        className="p-2 rounded-full text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReciter(track.reciterId, track.moshafId);
                    }}
                    className="text-sm font-medium text-[var(--text-secondary)] hover:underline truncate text-left cursor-pointer"
                  >
                    {track.reciterName}
                  </button>
                  {track.moshafName && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-muted)] truncate max-w-[170px]">
                      {track.moshafName}
                    </span>
                  )}
                </div>
              </div>

              {/* Seekbar + Controls */}
              <div className="space-y-5">
                <div dir="ltr" className="space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={player.duration || 100}
                    step={0.5}
                    value={player.currentTime}
                    disabled={player.duration === 0}
                    onChange={(e) => onSeek(Number(e.target.value))}
                    aria-label="Seek position"
                    className="furqaan-range w-full h-1.5 rounded-full"
                    style={{
                      background: `linear-gradient(to right, var(--accent-emerald) ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
                    }}
                  />
                  <div className="flex justify-between text-xs text-[var(--text-muted)] tabular-nums">
                    <span>{formatTime(player.currentTime)}</span>
                    <span>{formatTime(player.duration)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between px-2">
                  <button
                    type="button"
                    onClick={onToggleShuffle}
                    aria-label="Toggle shuffle"
                    className={`p-2 rounded-full cursor-pointer ${
                      player.shuffle
                        ? "text-[var(--accent-emerald)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Shuffle className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Previous surah"
                    className="p-2 rounded-full text-[var(--text-primary)] cursor-pointer"
                  >
                    <SkipBack className="w-6 h-6 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={player.isPlaying ? "Pause" : "Play"}
                    className="w-14 h-14 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] flex items-center justify-center shadow-xl cursor-pointer"
                  >
                    {player.isBuffering ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : player.isPlaying ? (
                      <Pause className="w-6 h-6 fill-current" />
                    ) : (
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Next surah"
                    className="p-2 rounded-full text-[var(--text-primary)] cursor-pointer"
                  >
                    <SkipForward className="w-6 h-6 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onCycleRepeat}
                    aria-label="Repeat"
                    className={`p-2 rounded-full cursor-pointer ${
                      player.repeat !== "off"
                        ? "text-[var(--accent-emerald)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {player.repeat === "one" ? (
                      <Repeat1 className="w-5 h-5" />
                    ) : (
                      <Repeat className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const order: SleepTimerMode[] = [
                        "off",
                        15,
                        30,
                        60,
                        "end_of_surah",
                      ];
                      const nextIdx =
                        (order.indexOf(player.sleepTimerMode) + 1) % order.length;
                      onSetSleepTimer(order[nextIdx]);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                      player.sleepTimerMode !== "off"
                        ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/40 text-[var(--accent-emerald)]"
                        : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    {player.sleepTimerMode === "off"
                      ? "Sleep Timer"
                      : player.sleepTimerMode === "end_of_surah"
                      ? "Sleep: End of Surah"
                      : player.sleepRemainingSecs !== null
                      ? `Sleep: ${Math.floor(player.sleepRemainingSecs / 60)}:${String(
                          player.sleepRemainingSecs % 60
                        ).padStart(2, "0")}`
                      : `Sleep: ${player.sleepTimerMode}m`}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-4 pb-8 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t("upNext")}
                </span>
                {player.queue.length > 1 && (
                  <button
                    type="button"
                    onClick={onClearQueue}
                    className="text-xs font-semibold text-rose-400 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t("clearQueue")}
                  </button>
                )}
              </div>
              <div className="space-y-1">
                {player.queue.map((qTrack, idx) => {
                  const s = SURAH_BY_NUMBER.get(qTrack.surahNumber);
                  const active = idx === player.queueIndex;
                  return (
                    <div
                      key={`${qTrack.trackKey}-${idx}`}
                      className={`px-3 py-2.5 rounded-xl flex items-center gap-2.5 ${
                        active
                          ? "bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                          : "bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onPlayAt(idx)}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <ReciterCover
                          reciterId={qTrack.reciterId}
                          reciterName={qTrack.reciterName}
                          size="xs"
                          rounded="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">
                            {s ? `${s.number}. ${lang === "ar" ? s.nameAr : s.transliteration}` : `Surah ${qTrack.surahNumber}`}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">
                            {qTrack.reciterName}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveQueueItem(idx, idx - 1)}
                          aria-label="Move up"
                          className="p-1.5 text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === player.queue.length - 1}
                          onClick={() => onMoveQueueItem(idx, idx + 1)}
                          aria-label="Move down"
                          className="p-1.5 text-[var(--text-muted)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {!active && (
                          <button
                            type="button"
                            onClick={() => onRemoveQueueItem(idx)}
                            aria-label="Remove from queue"
                            className="p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
