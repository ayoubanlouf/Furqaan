import React from "react";
import { Download, Loader2, Sparkles, X } from "lucide-react";

interface UpdateDialogProps {
  open: boolean;
  version: string;
  notes?: string;
  installing: boolean;
  downloadPct?: number | null;
  isAndroid?: boolean;
  onDownload: () => void;
  onDismiss: () => void;
}

export const UpdateDialog: React.FC<UpdateDialogProps> = ({
  open,
  version,
  notes,
  installing,
  downloadPct = null,
  isAndroid = false,
  onDownload,
  onDismiss,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={() => {
        if (!installing) onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/40 flex items-center justify-center text-[var(--accent-emerald)] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="update-dialog-title"
                className="text-base font-bold text-[var(--text-primary)]"
              >
                New Update Available
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Furqaan{" "}
                <span className="font-semibold text-[var(--accent-emerald)]">
                  v{version}
                </span>{" "}
                is ready to download.
              </p>
            </div>
          </div>

          {!installing && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss update"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {notes && notes.trim().length > 0 && (
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed max-h-40 overflow-y-auto whitespace-pre-line">
            {notes.trim()}
          </div>
        )}

        {installing && downloadPct !== null && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
              <span>Downloading update...</span>
              <span>{downloadPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-emerald)] transition-all"
                style={{ width: `${downloadPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={installing}
            onClick={onDismiss}
            className="px-4 py-2 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Later
          </button>
          <button
            type="button"
            disabled={installing}
            onClick={onDownload}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[var(--accent-emerald)] hover:brightness-110 text-xs font-bold text-black disabled:opacity-60 cursor-pointer transition-all"
          >
            {installing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {downloadPct !== null ? `Downloading ${downloadPct}%` : "Downloading..."}
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                {isAndroid ? "Download APK" : "Download & Install"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
