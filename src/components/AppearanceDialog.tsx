import React, { useEffect, useRef } from "react";
import { Check, Palette, X } from "lucide-react";
import { ACCENT_OPTIONS, SURFACE_OPTIONS, ThemeConfig } from "../data/themes";

interface AppearanceDialogProps {
  open: boolean;
  theme: ThemeConfig;
  onChange: (next: ThemeConfig) => void;
  onClose: () => void;
}

export const AppearanceDialog: React.FC<AppearanceDialogProps> = ({
  open,
  theme,
  onChange,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="furqaan-dialog"
      aria-labelledby="appearance-title"
    >
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[var(--accent-emerald)]" />
            <h2
              id="appearance-title"
              className="text-lg font-bold text-[var(--text-primary)]"
            >
              Appearance
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appearance settings"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Surface Darkness Axis */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Surface Mode
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {SURFACE_OPTIONS.map((opt) => {
              const active = theme.surface === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...theme, surface: opt.id })}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                    active
                      ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div
                    className="w-full h-7 rounded-lg border border-black/20"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {opt.label}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {opt.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Color Axis */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Accent Color
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ACCENT_OPTIONS.map((opt) => {
              const active = theme.accent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...theme, accent: opt.id })}
                  className={`px-3 py-2.5 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: opt.hex }}
                  >
                    {active && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </dialog>
  );
};
