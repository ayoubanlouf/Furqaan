import React from "react";
import {
  CheckCircle2,
  Heart,
  ListOrdered,
  Loader2,
  Pause,
  Play,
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

interface PlayerBarProps {
  player: AudioPlayerState;
  isCurrentLiked: boolean;
  isCurrentDownloaded: boolean;
  showQueue: boolean;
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
  onToggleQueue: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export const PlayerBar: React.FC<PlayerBarProps> = ({
  player,
  isCurrentLiked,
  isCurrentDownloaded,
  showQueue,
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
  onToggleQueue,
}) => {
  const track = player.currentTrack;
  const surah = track ? SURAH_BY_NUMBER.get(track.surahNumber) : null;
  const progressPct =
    player.duration > 0 ? Math.min(100, (player.currentTime / player.duration) * 100) : 0;

  return (
    <footer className="h-[88px] shrink-0 glass-surface border-t border-[var(--border-subtle)] px-5 flex items-center justify-between gap-4 z-30 select-none">
      {/* Left: Now Playing Info */}
      <div className="w-[30%] min-w-[200px] flex items-center gap-3.5">
        {track && surah ? (
          <>
            <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col items-center justify-center shrink-0">
              <span className="text-[11px] font-semibold text-[var(--accent-emerald)] tabular-nums leading-none">
                {String(surah.number).padStart(3, "0")}
              </span>
              <span className="font-arabic text-sm text-[var(--text-primary)] leading-tight mt-0.5">
                {surah.nameAr}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {surah.transliteration}
                </span>
                {isCurrentDownloaded && (
                  <span
                    title="Playing from offline storage"
                    className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] shrink-0"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Offline
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenReciter(track.reciterId, track.moshafId)}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline truncate block text-left cursor-pointer"
              >
                {track.reciterName} · {track.moshafName}
              </button>
            </div>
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
          </>
        ) : (
          <div className="text-xs text-[var(--text-muted)]">
            Select a reciter and surah to begin listening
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
            className="w-10 h-10 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[#04110b] flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer"
          >
            {player.isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : player.isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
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

        {/* Seekbar */}
        <div className="w-full flex items-center gap-2.5">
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
            className="furqaan-range flex-1 h-1.5 rounded-full"
            style={{
              background: `linear-gradient(to right, var(--accent-emerald) ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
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

      {/* Right: Speed, Queue & Volume */}
      <div className="w-[26%] min-w-[190px] flex items-center justify-end gap-3">
        <select
          aria-label="Playback speed"
          value={player.playbackRate}
          onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
          className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium rounded-lg px-2 py-1 cursor-pointer tabular-nums"
        >
          {SPEED_OPTIONS.map((rate) => (
            <option key={rate} value={rate}>
              {rate}x
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleQueue}
          aria-label="Toggle playback queue"
          aria-pressed={showQueue}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            showQueue
              ? "bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <ListOrdered className="w-4 h-4" />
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
            className="furqaan-range w-full h-1.5 rounded-full"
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
