import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Heart,
  Loader2,
  PanelRight,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { AudioPlayerState, formatTime } from "../hooks/useAudioPlayer";
import { TrackRef } from "../types";
import { ContextMenuTarget } from "./ContextMenu";
import { ReciterCover } from "./ReciterCover";
import { useI18n } from "../i18n";

interface PlayerBarProps {
  player: AudioPlayerState;
  isCurrentLiked: boolean;
  isCurrentDownloaded: boolean;
  rightPanelOpen: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (secs: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: (track: TrackRef) => void;
  onOpenReciter: (reciterId: number, moshafId: number) => void;
  onToggleRightPanel: () => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export const PlayerBar: React.FC<PlayerBarProps> = ({
  player,
  isCurrentLiked,
  isCurrentDownloaded,
  rightPanelOpen,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onPlaybackRateChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onOpenReciter,
  onToggleRightPanel,
  onOpenContextMenu,
}) => {
  const [speedOpen, setSpeedOpen] = useState(false);
  const { lang, t } = useI18n();
  const speedRef = useRef<HTMLDivElement | null>(null);
  const track = player.currentTrack;
  const surah = track ? SURAH_BY_NUMBER.get(track.surahNumber) : null;
  const progressPct =
    player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;

  useEffect(() => {
    if (!speedOpen) return;
    const onDown = (e: MouseEvent) => {
      if (speedRef.current && !speedRef.current.contains(e.target as Node)) {
        setSpeedOpen(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [speedOpen]);

  return (
    <footer
      className="h-[84px] shrink-0 px-4 flex items-center justify-between gap-4 z-30 select-none bg-[var(--bg-canvas)]"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 40% 100% at 50% 100%, var(--accent-emerald-glow-soft) 0%, transparent 75%)",
      }}
    >
      {/* Left: Now Playing Info (right-clickable + '+' add to playlist) */}
      <div
        onContextMenu={(e) => {
          if (!track) return;
          e.preventDefault();
          e.stopPropagation();
          onOpenContextMenu(e.clientX, e.clientY, { kind: "track", track });
        }}
        className="w-[30%] min-w-[200px] flex items-center gap-3 overflow-hidden"
      >
        {track && surah ? (
          <>
            <ReciterCover
              reciterId={track.reciterId}
              reciterName={track.reciterName}
              size="sm"
              rounded="xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {surah.number}. {lang === "ar" ? surah.nameAr : surah.transliteration}
                </span>
                {isCurrentDownloaded && (
                  <span
                    title="Playing from offline storage"
                    className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] shrink-0"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {t("offlineMode")}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenReciter(track.reciterId, track.moshafId)}
                className="w-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline truncate block text-left cursor-pointer"
              >
                {track.reciterName} · {track.moshafName}
              </button>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLike(track)}
                aria-label={isCurrentLiked ? "Remove from liked surahs" : "Like surah"}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  isCurrentLiked
                    ? "text-[var(--accent-emerald)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Heart className={`w-4 h-4 ${isCurrentLiked ? "fill-current" : ""}`} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenContextMenu(rect.left, rect.top - 260, {
                    kind: "track",
                    track,
                  });
                }}
                title="Add to playlist / options"
                aria-label="Add current surah to playlist"
                className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="text-xs text-[var(--text-muted)]">
            {t("selectToListen")}
          </div>
        )}
      </div>

      {/* Center: Playback Controls + Seekbar */}
      <div className="flex-1 max-w-[560px] flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            aria-pressed={player.shuffle}
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              player.shuffle
                ? "text-[var(--accent-emerald)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!track}
            aria-label="Previous surah"
            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!track}
            aria-label={player.isPlaying ? "Pause" : "Play"}
            className="w-9 h-9 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] hover:scale-105 text-[var(--accent-contrast)] flex items-center justify-center transition-all active:scale-95 disabled:opacity-40 cursor-pointer shadow-md"
          >
            {player.isBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : player.isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!track}
            aria-label="Next surah"
            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35 transition-colors cursor-pointer"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label={`Repeat: ${player.repeat}`}
            className={`p-1.5 rounded-full transition-colors cursor-pointer ${
              player.repeat !== "off"
                ? "text-[var(--accent-emerald)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {player.repeat === "one" ? (
              <Repeat1 className="w-4 h-4" />
            ) : (
              <Repeat className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Seekbar (always LTR so time & fill progress left-to-right even in RTL UI) */}
        <div dir="ltr" className="w-full flex items-center gap-2.5">
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums w-11 text-right">
            {formatTime(player.currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={player.duration || 100}
            step={0.5}
            value={player.currentTime}
            disabled={!track || player.duration === 0}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Seek position"
            className="furqaan-range flex-1 h-1 rounded-full"
            style={{
              background: `linear-gradient(to right, var(--accent-emerald) ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
            }}
          />
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums w-11">
            {formatTime(player.duration)}
          </span>
        </div>

        {player.error && (
          <div className="text-[11px] text-amber-400 truncate max-w-full">
            {player.error}
          </div>
        )}
      </div>

      {/* Right: Custom Speed Popover, Panel Toggle & Volume */}
      <div className="w-[26%] min-w-[190px] flex items-center justify-end gap-3">
        <div ref={speedRef} className="relative">
          <button
            type="button"
            onClick={() => setSpeedOpen((o) => !o)}
            aria-label="Playback speed"
            aria-expanded={speedOpen}
            className="inline-flex items-center gap-1 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold rounded-full px-2.5 py-1.5 cursor-pointer tabular-nums transition-colors"
          >
            <span>{player.playbackRate}x</span>
            <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
          </button>

          {speedOpen && (
            <div className="absolute bottom-10 right-0 w-28 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl z-50">
              {SPEED_OPTIONS.map((rate) => {
                const active = player.playbackRate === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      onPlaybackRateChange(rate);
                      setSpeedOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-left text-xs font-semibold flex items-center justify-between cursor-pointer tabular-nums ${
                      active
                        ? "text-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <span>{rate}x</span>
                    {active && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-label="Toggle Now Playing panel"
          aria-pressed={rightPanelOpen}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            rightPanelOpen
              ? "bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 w-28">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={player.isMuted ? "Unmute" : "Mute"}
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {player.isMuted || player.volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={player.isMuted ? 0 : player.volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="furqaan-range w-full h-1 rounded-full"
            style={{
              background: `linear-gradient(to right, var(--text-primary) ${
                (player.isMuted ? 0 : player.volume) * 100
              }%, rgba(255,255,255,0.16) ${(player.isMuted ? 0 : player.volume) * 100}%)`,
            }}
          />
        </div>
      </div>
    </footer>
  );
};
