import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  HardDrive,
  Info,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Settings,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { ACCENT_OPTIONS, SURFACE_OPTIONS, ThemeConfig } from "../data/themes";
import { LANGUAGE_OPTIONS, useI18n } from "../i18n";
import {
  APP_VERSION,
  getClientPlatform,
  isTauriRuntime,
} from "../services/tauriBridge";
import { SleepTimerMode } from "../hooks/useAudioPlayer";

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
  hasAvailableUpdate?: boolean;
  updateDownloadPct?: number | null;
  sleepTimerMode: SleepTimerMode;
  sleepRemainingSecs: number | null;
  onSetSleepTimer: (mode: SleepTimerMode) => void;
  onThemeChange: (next: ThemeConfig) => void;
  onSystemSettingsChange: (next: SystemSettings) => void;
  onToggleOfflineMode: () => void;
  onCheckForUpdates: () => void;
  onInstallUpdate?: () => void;
  onOpenDownloads: () => void;
  onClearAllDownloads: () => void;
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
  hasAvailableUpdate = false,
  updateDownloadPct = null,
  sleepTimerMode,
  sleepRemainingSecs,
  onSetSleepTimer,
  onThemeChange,
  onSystemSettingsChange,
  onToggleOfflineMode,
  onCheckForUpdates,
  onInstallUpdate,
  onOpenDownloads,
  onClearAllDownloads,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { lang, setLang, t } = useI18n();
  const inTauri = isTauriRuntime();
  const platform = getClientPlatform();
  const isDesktop = platform === "desktop-tauri" || platform === "web-desktop";
  const [confirmClearStorage, setConfirmClearStorage] = useState(false);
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
                      className={`p-3 rounded-xl border text-start transition-all cursor-pointer space-y-2 ${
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
                          {t(`surface_${opt.id}` as "surface_obscure")}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {t(`surface_${opt.id}Desc` as "surface_obscureDesc")}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t("accentColor")}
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
                        {t(`accent_${opt.id}` as "accent_emerald")}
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
            {platform === "desktop-tauri" && (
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

            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Moon className="w-4 h-4 text-[var(--accent-emerald)]" />
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      Sleep Timer
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Automatically pause playback after a set time
                    </div>
                  </div>
                </div>
                {sleepTimerMode !== "off" && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[11px] font-bold tabular-nums shrink-0">
                    {sleepTimerMode === "end_of_surah"
                      ? "End of Surah"
                      : sleepRemainingSecs !== null
                      ? `${Math.floor(sleepRemainingSecs / 60)}:${String(
                          sleepRemainingSecs % 60
                        ).padStart(2, "0")}`
                      : `${sleepTimerMode}m`}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "off", label: "Off" },
                    { id: 15, label: "15m" },
                    { id: 30, label: "30m" },
                    { id: 45, label: "45m" },
                    { id: 60, label: "60m" },
                    { id: "end_of_surah", label: "End of Surah" },
                  ] as { id: SleepTimerMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={String(opt.id)}
                    type="button"
                    onClick={() => onSetSleepTimer(opt.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                      sleepTimerMode === opt.id
                        ? "bg-[var(--accent-emerald)] text-[var(--accent-contrast)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "storage" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                  {downloadsCount} {t("offlineSurahsCount")}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                  {formatBytes(downloadsTotalBytes)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {downloadsCount > 0 && !confirmClearStorage && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearStorage(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--bg-elevated)] hover:bg-rose-500/15 border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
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

            {confirmClearStorage && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-primary)]">
                  Delete all {downloadsCount} offline surahs?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClearStorage(false)}
                    className="px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                  >
                    {t("cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllDownloads();
                      setConfirmClearStorage(false);
                    }}
                    className="px-3 py-1.5 rounded-full bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Delete All
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "about" && (
          <div className="space-y-4">
            {inTauri ? (
              <>
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      Furqaan v{APP_VERSION}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {updateStatus ?? t("autoUpdateHint")}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={checkingUpdate || installingUpdate}
                    onClick={
                      hasAvailableUpdate && onInstallUpdate
                        ? onInstallUpdate
                        : onCheckForUpdates
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                      hasAvailableUpdate && !installingUpdate
                        ? "bg-[var(--accent-emerald)] hover:brightness-110 text-black font-bold"
                        : "bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--text-primary)]"
                    }`}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${checkingUpdate || installingUpdate ? "animate-spin" : ""}`}
                    />
                    {installingUpdate
                      ? updateDownloadPct !== null
                        ? `Downloading ${updateDownloadPct}%`
                        : "Installing..."
                      : checkingUpdate
                      ? t("checkingUpdates")
                      : hasAvailableUpdate
                      ? platform === "android-tauri"
                        ? "Download APK"
                        : "Download & Install"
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

                  {platform === "desktop-tauri" && (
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
                  )}
                </div>
              </>
            ) : platform === "web-android" ? (
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Furqaan Web Player
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    Want background playback &amp; lock-screen controls?
                  </div>
                </div>
                <a
                  href="/download#android"
                  className="px-4 py-2 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] text-xs font-bold shrink-0"
                >
                  Get Android App
                </a>
              </div>
            ) : platform === "web-ios" ? (
              <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Furqaan Web Player
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    Tap Share → Add to Home Screen for an app-like experience.
                  </div>
                </div>
                <span className="px-3.5 py-2 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold shrink-0">
                  Web App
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
            )}

            {isDesktop && (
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
            )}
          </div>
        )}
      </div>
    </dialog>
  );
};
