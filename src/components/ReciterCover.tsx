import React, { useState } from "react";
import { ListMusic } from "lucide-react";
import { getReciterPhotoUrl } from "../data/reciterPhotos";
import { TrackRef } from "../types";

interface CoverPalette {
  bg: string;
  glow: string;
  accent: string;
}

const COVER_PALETTES: CoverPalette[] = [
  {
    bg: "linear-gradient(145deg, #06281e 0%, #0b1318 100%)",
    glow: "rgba(16, 185, 129, 0.36)",
    accent: "#34d399",
  },
  {
    bg: "linear-gradient(145deg, #1b2238 0%, #0b0f17 100%)",
    glow: "rgba(96, 165, 250, 0.30)",
    accent: "#93c5fd",
  },
  {
    bg: "linear-gradient(145deg, #2d200c 0%, #110f0d 100%)",
    glow: "rgba(212, 168, 83, 0.34)",
    accent: "#e9c46a",
  },
  {
    bg: "linear-gradient(145deg, #1f1730 0%, #0d0c14 100%)",
    glow: "rgba(167, 139, 250, 0.30)",
    accent: "#c4b5fd",
  },
  {
    bg: "linear-gradient(145deg, #0c262b 0%, #091115 100%)",
    glow: "rgba(45, 212, 191, 0.32)",
    accent: "#5eead4",
  },
  {
    bg: "linear-gradient(145deg, #2b171d 0%, #110b0e 100%)",
    glow: "rgba(244, 114, 182, 0.26)",
    accent: "#f9a8d4",
  },
  {
    bg: "linear-gradient(145deg, #182616 0%, #0b100b 100%)",
    glow: "rgba(132, 204, 22, 0.28)",
    accent: "#bef264",
  },
  {
    bg: "linear-gradient(145deg, #1d2129 0%, #0b0d11 100%)",
    glow: "rgba(148, 163, 184, 0.28)",
    accent: "#cbd5e1",
  },
];

export function getReciterPalette(reciterId: number): CoverPalette {
  const idx = Math.abs(reciterId) % COVER_PALETTES.length;
  return COVER_PALETTES[idx];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface ReciterCoverProps {
  reciterId: number;
  reciterName: string;
  reciterNameAr?: string;
  imageUrl?: string;
  surahNumber?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  rounded?: "lg" | "xl" | "2xl" | "full";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ReciterCoverProps["size"]>, string> = {
  xs: "w-9 h-9 text-[11px]",
  sm: "w-11 h-11 text-xs",
  md: "w-full aspect-square text-lg",
  lg: "w-36 h-36 md:w-44 md:h-44 text-2xl",
  xl: "w-full aspect-square text-3xl",
};

const ROUNDED_CLASSES: Record<NonNullable<ReciterCoverProps["rounded"]>, string> = {
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

export const ReciterCover: React.FC<ReciterCoverProps> = ({
  reciterId,
  reciterName,
  reciterNameAr,
  imageUrl,
  surahNumber,
  size = "md",
  rounded = "xl",
  className = "",
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = getReciterPalette(reciterId);
  const resolvedUrl = imageUrl ?? getReciterPhotoUrl(reciterId);
  const showImage = Boolean(resolvedUrl && !imgFailed);

  return (
    <div
      className={`relative overflow-hidden shrink-0 border border-[var(--border-subtle)] flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${ROUNDED_CLASSES[rounded]} ${className}`}
      style={{ background: showImage ? "var(--bg-surface)" : palette.bg }}
    >
      {showImage ? (
        <img
          src={resolvedUrl}
          alt={reciterName}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center scale-[1.03]"
        />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 30% 25%, ${palette.glow} 0%, transparent 70%)`,
            }}
          />

          {(size === "md" || size === "lg" || size === "xl") && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full opacity-[0.08] pointer-events-none"
              style={{ color: palette.accent }}
            >
              <polygon
                points="50,8 62,38 92,50 62,62 50,92 38,62 8,50 38,38"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle
                cx="50"
                cy="50"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>
          )}

          <div className="relative z-10 flex flex-col items-center justify-center px-2 text-center">
            {reciterNameAr && (size === "md" || size === "lg" || size === "xl") ? (
              <span
                className="font-arabic leading-snug line-clamp-2 drop-shadow-sm"
                style={{ color: palette.accent }}
              >
                {reciterNameAr}
              </span>
            ) : (
              <span
                className="font-bold tracking-tight"
                style={{ color: palette.accent }}
              >
                {getInitials(reciterName)}
              </span>
            )}
          </div>
        </>
      )}

      {surahNumber !== undefined && (size === "lg" || size === "xl") && (
        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white tabular-nums">
          Surah {String(surahNumber).padStart(3, "0")}
        </span>
      )}
    </div>
  );
};

export const PlaylistMosaicCover: React.FC<{
  tracks: TrackRef[];
  sizeClass?: string;
}> = ({ tracks, sizeClass = "w-11 h-11 rounded-xl" }) => {
  const uniqueReciters: TrackRef[] = [];
  const seen = new Set<number>();
  for (const t of tracks) {
    if (!seen.has(t.reciterId)) {
      seen.add(t.reciterId);
      uniqueReciters.push(t);
    }
    if (uniqueReciters.length === 4) break;
  }

  if (uniqueReciters.length === 0) {
    return (
      <div
        className={`${sizeClass} bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0`}
      >
        <ListMusic className="w-5 h-5 text-[var(--accent-gold)]" />
      </div>
    );
  }

  if (uniqueReciters.length < 4) {
    const first = uniqueReciters[0];
    return (
      <ReciterCover
        reciterId={first.reciterId}
        reciterName={first.reciterName}
        size="sm"
        rounded="xl"
        className={sizeClass}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} overflow-hidden border border-[var(--border-subtle)] grid grid-cols-2 grid-rows-2 shrink-0`}
    >
      {uniqueReciters.map((t) => (
        <ReciterCover
          key={t.reciterId}
          reciterId={t.reciterId}
          reciterName={t.reciterName}
          size="xs"
          rounded="lg"
          className="w-full h-full rounded-none border-0"
        />
      ))}
    </div>
  );
};
