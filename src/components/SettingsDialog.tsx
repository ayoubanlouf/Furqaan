import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  HardDrive,
  Info,
  Monitor,
  Palette,
  RefreshCw,
  Settings,
  WifiOff,
  X,
} from "lucide-react";
import { ACCENT_OPTIONS, SURFACE_OPTIONS, ThemeConfig } from "../data/themes";
import { LANGUAGE_OPTIONS, useI18n } from "../i18n";
import { isTauriRuntime } from "../services/tauriBridge";

export interface SystemSettings {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  discordRpc: boolean;
  autoCheckUpdates: boolean;
  autoInstallUpdates: boolean;
}

interface SettingsDialogProps {
  open: boolean;
  theme: ThemeConfig;
  systemSettings: SystemSettings;
  offlineMode: boolean;
  downloadsCount: number;
  downloadsTotalBytes: number;
  updateStatus: string | null;
  checkingUpdate: boolean;
  installingUpdate?: boolean;
  onThemeChange: (next: ThemeConfig) => void;
  onSystemSettingsChange: (next: SystemSettings) => void;
  onToggleOfflineMode: () => void;
  onCheckForUpdates: () => void;
  onOpenDownloads: () => void;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  open,
  theme,
  systemSettings,
  offlineMode,
  downloadsCount,
  downloadsTotalBytes,
  updateStatus,
  checkingUpdate,
  installingUpdate = false,
  onThemeChange,
  onSystemSettingsChange,
  onToggleOfflineMode,
  onCheckForUpdates,
  onOpenDownloads,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { lang, setLang, t } = useI18n();
  const inTauri = isTauriRuntime();
  const [tab, setTab] = useState<"appearance" | "system" | "storage" | "about">(
    "appearance"
  );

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
      style={{ maxWidth: "560px" }}
      aria-labelledby="settings-title"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[var(--accent-emerald)]" />
            <h2
              id="settings-title"
              className="text-lg font-bold text-[var(--text-primary)]"
            >
              {t("settings")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap border-b border-[var(--border-subtle)] pb-3">
          {(
            [
              { id: "appearance", label: t("appearance"), icon: Palette },
              { id: "system", label: t("system"), icon: Monitor },
              { id: "storage", label: t("storage"), icon: HardDrive },
              { id: "about", label: t("updatesInfo"), icon: Info },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent-emerald)] text-[var(--accent-contrast)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "appearance" && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t("language")}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = lang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLang(opt.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        active
                          ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{opt.nativeName}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {opt.label}
                        </div>
                      </div>
                      {active && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t("surfaceMode")}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {SURFACE_OPTIONS.map((opt) => {
                  const active = theme.surface === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onThemeChange({ ...theme, surface: opt.id })
                      }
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
                      onClick={() =>
                        onThemeChange({ ...theme, accent: opt.id })
                      }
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
                        {active && (
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        )}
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
        )}

        {tab === "system" && (
          <div className="space-y-3">
            {inTauri && (
              <>
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {t("launchOnStartup")}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t("launchOnStartupDesc")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={systemSettings.launchOnStartup}
                    onChange={(e) =>
                      onSystemSettingsChange({
                        ...systemSettings,
                        launchOnStartup: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[var(--accent-emerald)] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {t("minimizeToTray")}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t("minimizeToTrayDesc")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={systemSettings.minimizeToTray}
                    onChange={(e) =>
                      onSystemSettingsChange({
                        ...systemSettings,
                        minimizeToTray: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[var(--accent-emerald)] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {t("discordRpc")}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t("discordRpcDesc")}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={systemSettings.discordRpc}
                    onChange={(e) =>
                      onSystemSettingsChange({
                        ...systemSettings,
                        discordRpc: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[var(--accent-emerald)] cursor-pointer"
                  />
                </label>
              </>
            )}

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <WifiOff className="w-4 h-4 text-[var(--accent-gold)]" />
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {t("offlineModeSetting")}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {t("offlineModeDesc")}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleOfflineMode}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                  offlineMode
                    ? "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border border-[var(--accent-gold)]/40"
                    : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                }`}
              >
                {offlineMode ? t("on") : t("off")}
              </button>
            </div>
          </div>
        )}

        {tab === "storage" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {downloadsCount} {t("offlineSurahsCount")}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                  {formatBytes(downloadsTotalBytes)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDownloads();
                }}
                className="px-4 py-2 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] text-xs font-bold cursor-pointer"
              >
                {t("openDownloads")}
              </button>
            </div>
          </div>
        )}

        {tab === "about" && (
          <div className="space-y-4">
            {inTauri ? (
              <>
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      Furqaan v1.0.2
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {updateStatus ?? t("autoUpdateHint")}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={checkingUpdate || installingUpdate}
                    onClick={onCheckForUpdates}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingUpdate || installingUpdate ? "animate-spin" : ""}`}
                    />
                    {installingUpdate
                      ? "Installing..."
                      : checkingUpdate
                      ? t("checkingUpdates")
                      : t("checkForUpdates")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {t("autoCheckUpdates")}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {t("autoCheckUpdatesDesc")}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemSettings.autoCheckUpdates}
                      onChange={(e) =>
                        onSystemSettingsChange({
                          ...systemSettings,
                          autoCheckUpdates: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[var(--accent-emerald)] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
                    <div>
                      <div className="text-sm font-semibold text-[var(--text-primary)]">
                        {t("autoInstallUpdates")}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {t("autoInstallUpdatesDesc")}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={systemSettings.autoInstallUpdates}
                      onChange={(e) =>
                        onSystemSettingsChange({
                          ...systemSettings,
                          autoInstallUpdates: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[var(--accent-emerald)] cursor-pointer"
                    />
                  </label>
                </div>
              </>
            ) : (() => {
              const isMobileWeb =
                typeof navigator !== "undefined" &&
                (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
                  window.innerWidth < 768);
              return isMobileWeb ? (
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      Furqaan Web Player
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      Always up to date in your browser. Native Android app coming soon.
                    </div>
                  </div>
                  <span className="px-3.5 py-2 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold shrink-0">
                    Android Soon
                  </span>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      Furqaan Web Player
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      Always up to date in your browser. Want tray &amp; desktop media keys?
                    </div>
                  </div>
                  <a
                    href="/download"
                    className="px-4 py-2 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] text-xs font-bold shrink-0"
                  >
                    Get Windows App
                  </a>
                </div>
              );
            })()}

            <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t("keyboardShortcuts")}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{t("shortcutPlayPause")}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    Space
                  </kbd>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{t("shortcutSearch")}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    Ctrl + K
                  </kbd>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{t("shortcutSeek")}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    ← / →
                  </kbd>
                </div>
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>{t("shortcutMute")}</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    M
                  </kbd>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
};
