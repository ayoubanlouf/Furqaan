import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadedTrack, RepeatMode, TrackRef } from "../types";
import { dbRecordHistory, resolvePlayableUrl } from "../services/tauriBridge";

const AUDIO_PREFS_KEY = "furqaan_audio_prefs_v1";

function loadAudioPrefs(): { volume: number; isMuted: boolean; playbackRate: number } {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as {
        volume?: number;
        isMuted?: boolean;
        playbackRate?: number;
      };
      return {
        volume:
          typeof p.volume === "number"
            ? Math.max(0, Math.min(1, p.volume))
            : 0.85,
        isMuted: Boolean(p.isMuted),
        playbackRate:
          typeof p.playbackRate === "number" && p.playbackRate > 0
            ? p.playbackRate
            : 1,
      };
    }
  } catch {
    // ignore
  }
  return { volume: 0.85, isMuted: false, playbackRate: 1 };
}

export interface AudioPlayerState {
  currentTrack: TrackRef | null;
  queue: TrackRef[];
  queueIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  shuffle: boolean;
  repeat: RepeatMode;
  error: string | null;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function useAudioPlayer(
  downloadsMap: Map<string, DownloadedTrack>,
  onHistoryUpdated?: () => void
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<TrackRef[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const initialPrefs = useRef(loadAudioPrefs());
  const [volume, setVolume] = useState(initialPrefs.current.volume);
  const [isMuted, setIsMuted] = useState(initialPrefs.current.isMuted);
  const [playbackRate, setPlaybackRate] = useState(
    initialPrefs.current.playbackRate
  );
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [error, setError] = useState<string | null>(null);

  const currentTrack = queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;
  const lastSavedRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({ volume, isMuted, playbackRate })
      );
    } catch {
      // ignore
    }
  }, [isMuted, playbackRate, volume]);

  // Initialize single Audio instance
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.src = "";
    };
  }, []);

  const loadAndPlay = useCallback(
    (track: TrackRef, startAtSecs = 0) => {
      const audio = audioRef.current;
      if (!audio) return;
      setError(null);
      setIsBuffering(true);
      const local = downloadsMap.get(track.trackKey);
      const url = resolvePlayableUrl(track, local?.filePath);
      audio.src = url;
      audio.playbackRate = playbackRate;
      audio.volume = isMuted ? 0 : volume;
      if (startAtSecs > 0) {
        audio.currentTime = startAtSecs;
      }
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
          dbRecordHistory(track, startAtSecs).then(() => onHistoryUpdated?.());
        })
        .catch((err: unknown) => {
          setIsPlaying(false);
          setIsBuffering(false);
          setError(err instanceof Error ? err.message : "Unable to play audio");
        });
    },
    [downloadsMap, isMuted, onHistoryUpdated, playbackRate, volume]
  );

  const playQueue = useCallback(
    (tracks: TrackRef[], startIndex = 0, startAtSecs = 0) => {
      if (tracks.length === 0) return;
      const safeIdx = Math.max(0, Math.min(startIndex, tracks.length - 1));
      setQueue(tracks);
      setQueueIndex(safeIdx);
      loadAndPlay(tracks[safeIdx], startAtSecs);
    },
    [loadAndPlay]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err: unknown) =>
          setError(err instanceof Error ? err.message : "Playback failed")
        );
    } else {
      audio.pause();
      setIsPlaying(false);
      dbRecordHistory(currentTrack, audio.currentTime).then(() => onHistoryUpdated?.());
    }
  }, [currentTrack, onHistoryUpdated]);

  const playNext = useCallback(() => {
    if (queue.length === 0) return;
    if (repeat === "one" && currentTrack) {
      loadAndPlay(currentTrack, 0);
      return;
    }
    let nextIdx: number;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === queueIndex);
    } else {
      nextIdx = queueIndex + 1;
      if (nextIdx >= queue.length) {
        if (repeat === "all") {
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
    }
    setQueueIndex(nextIdx);
    loadAndPlay(queue[nextIdx], 0);
  }, [currentTrack, loadAndPlay, queue, queueIndex, repeat, shuffle]);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const prevIdx = queueIndex - 1 < 0 ? (repeat === "all" ? queue.length - 1 : 0) : queueIndex - 1;
    setQueueIndex(prevIdx);
    loadAndPlay(queue[prevIdx], 0);
  }, [loadAndPlay, queue, queueIndex, repeat]);

  const seekTo = useCallback((secs: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = secs;
    setCurrentTime(secs);
  }, []);

  const changeVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      return next;
    });
  }, [volume]);

  const changePlaybackRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"));
  }, []);

  const insertPlayNext = useCallback(
    (track: TrackRef) => {
      if (queue.length === 0 || queueIndex < 0) {
        playQueue([track], 0);
        return;
      }
      setQueue((prev) => {
        const next = [...prev];
        next.splice(queueIndex + 1, 0, track);
        return next;
      });
    },
    [playQueue, queue.length, queueIndex]
  );

  const enqueueTrack = useCallback(
    (track: TrackRef) => {
      if (queue.length === 0 || queueIndex < 0) {
        playQueue([track], 0);
        return;
      }
      setQueue((prev) => [...prev, track]);
    },
    [playQueue, queue.length, queueIndex]
  );

  const moveQueueItem = useCallback((fromIdx: number, toIdx: number) => {
    setQueue((prev) => {
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.length ||
        toIdx >= prev.length ||
        fromIdx === toIdx
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setQueueIndex((cur) => {
      if (cur === fromIdx) return toIdx;
      if (fromIdx < cur && toIdx >= cur) return cur - 1;
      if (fromIdx > cur && toIdx <= cur) return cur + 1;
      return cur;
    });
  }, []);

  const removeQueueItem = useCallback((idx: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== idx));
    setQueueIndex((cur) => {
      if (idx < cur) return cur - 1;
      if (idx === cur) return Math.max(0, cur - 1);
      return cur;
    });
  }, []);

  const clearQueue = useCallback(() => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }
  }, [currentTrack]);

  // Wire audio DOM events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      const now = Date.now();
      if (currentTrack && now - lastSavedRef.current > 10000) {
        lastSavedRef.current = now;
        dbRecordHistory(currentTrack, audio.currentTime);
      }
    };
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const onEnded = () => playNext();
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setError("Audio stream unavailable. Check your connection or play a downloaded surah.");
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [currentTrack, playNext]);

  // Global keyboard shortcuts (Spacebar play/pause, Left/Right seek ±10s, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentTrack) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        const audio = audioRef.current;
        if (audio) seekTo(Math.min(audio.duration || 0, audio.currentTime + 10));
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        const audio = audioRef.current;
        if (audio) seekTo(Math.max(0, audio.currentTime - 10));
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentTrack, seekTo, toggleMute, togglePlayPause]);

  return {
    state: {
      currentTrack,
      queue,
      queueIndex,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      isMuted,
      playbackRate,
      shuffle,
      repeat,
      error,
    } as AudioPlayerState,
    playQueue,
    togglePlayPause,
    playNext,
    playPrev,
    seekTo,
    changeVolume,
    toggleMute,
    changePlaybackRate,
    toggleShuffle: () => setShuffle((s) => !s),
    cycleRepeat,
    insertPlayNext,
    enqueueTrack,
    moveQueueItem,
    removeQueueItem,
    clearQueue,
  };
}
