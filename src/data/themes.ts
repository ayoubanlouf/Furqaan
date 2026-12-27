import { AccentTheme, SurfaceTheme } from "../types";
import { isTauriRuntime } from "../services/tauriBridge";

const THEME_STORAGE_KEY = "furqaan_theme_v1";

export interface ThemeConfig {
  surface: SurfaceTheme;
  accent: AccentTheme;
}

export const SURFACE_OPTIONS: {
  id: SurfaceTheme;
  label: string;
  description: string;
  swatch: string;
}[] = [
  {
    id: "obscure",
    label: "Obscure",
    description: "OLED pitch-black",
    swatch: "#000000",
  },
  {
    id: "dark",
    label: "Dark",
    description: "Soft charcoal",
    swatch: "#101419",
  },
  {
    id: "light",
    label: "Light",
    description: "Soft matte stone",
    swatch: "#eceff3",
  },
];

export const ACCENT_OPTIONS: {
  id: AccentTheme;
  label: string;
  hex: string;
}[] = [
  { id: "emerald", label: "Emerald", hex: "#10b981" },
  { id: "gold", label: "Gold", hex: "#d4a853" },
  { id: "crimson", label: "Crimson", hex: "#ef4444" },
  { id: "sapphire", label: "Sapphire", hex: "#3b82f6" },
  { id: "violet", label: "Violet", hex: "#8b5cf6" },
  { id: "rose", label: "Rose", hex: "#ec4899" },
];

export function loadSavedTheme(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
      return {
        surface:
          parsed.surface === "obscure" ||
          parsed.surface === "dark" ||
          parsed.surface === "light"
            ? parsed.surface
            : "dark",
        accent:
          parsed.accent === "emerald" ||
          parsed.accent === "gold" ||
          parsed.accent === "crimson" ||
          parsed.accent === "sapphire" ||
          parsed.accent === "violet" ||
          parsed.accent === "rose"
            ? parsed.accent
            : "emerald",
      };
    }
  } catch {
    // ignore
  }
  return { surface: "dark", accent: "emerald" };
}

export function applyTheme(config: ThemeConfig): void {
  const root = document.documentElement;
  root.setAttribute("data-runtime", isTauriRuntime() ? "desktop" : "web");
  root.setAttribute("data-surface", config.surface);
  root.setAttribute("data-accent", config.accent);
  root.style.colorScheme = config.surface === "light" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}
