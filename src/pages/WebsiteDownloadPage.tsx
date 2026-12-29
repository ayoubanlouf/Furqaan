import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Monitor,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface ReleaseAsset {
  name: string;
  size: number;
  browser_download_url: string;
}

interface GithubRelease {
  tag_name: string;
  published_at: string;
  body?: string;
  html_url: string;
  assets: ReleaseAsset[];
}

interface WebsiteDownloadPageProps {
  onOpenChangelog: () => void;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const WebsiteDownloadPage: React.FC<WebsiteDownloadPageProps> = ({
  onOpenChangelog,
}) => {
  const [release, setRelease] = useState<GithubRelease | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("https://api.github.com/repos/ayoubanlouf/Furqaan/releases/latest")
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json() as Promise<GithubRelease>;
      })
      .then((data) => {
        if (active) {
          setRelease(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const exeAsset = release?.assets.find(
    (a) => a.name.endsWith("-setup.exe") || a.name.endsWith(".exe")
  );
  const msiAsset = release?.assets.find((a) => a.name.endsWith(".msi"));
  const apkAsset = release?.assets.find((a) => a.name.endsWith(".apk"));
  const isAndroidVisitor =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

  const windowsCard = (
    <div
      key="windows"
      className="p-6 sm:p-8 rounded-3xl bg-white/[0.03] border border-white/[0.09] space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div className="flex items-center gap-3">
          <Monitor className="w-5 h-5 text-[#10b981]" />
          <div>
            <div className="text-base font-bold text-white">
              Windows (64-bit)
            </div>
            <div className="text-xs text-[#7b8696]">
              Windows 10 &amp; Windows 11
            </div>
          </div>
        </div>

        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#9aa4b2]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Checking latest release...
          </span>
        ) : release ? (
          <button
            type="button"
            onClick={onOpenChangelog}
            title="View release notes"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10b981]/15 hover:bg-[#10b981]/25 border border-[#10b981]/30 text-xs font-bold text-[#34d399] transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Latest: {release.tag_name}
          </button>
        ) : null}
      </div>

      {error || (!loading && !exeAsset) ? (
        <div className="text-center py-6 space-y-4">
          <p className="text-sm text-[#9aa4b2]">
            Download the latest Windows installer directly from our GitHub
            Releases page:
          </p>
          <a
            href="https://github.com/ayoubanlouf/Furqaan/releases/latest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] text-sm font-extrabold transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Latest Release
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {exeAsset && (
            <a
              href={exeAsset.browser_download_url}
              className="flex items-center justify-between p-5 rounded-2xl bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] transition-colors"
            >
              <div className="space-y-1">
                <div className="text-sm font-extrabold">
                  Windows Setup (.exe)
                </div>
                <div className="text-xs font-semibold opacity-80">
                  Recommended · {formatMb(exeAsset.size)}
                </div>
              </div>
              <Download className="w-5 h-5 shrink-0" />
            </a>
          )}

          {msiAsset && (
            <a
              href={msiAsset.browser_download_url}
              className="flex items-center justify-between p-5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white transition-colors"
            >
              <div className="space-y-1">
                <div className="text-sm font-bold">
                  Windows Installer (.msi)
                </div>
                <div className="text-xs text-[#9aa4b2]">
                  Enterprise package · {formatMb(msiAsset.size)}
                </div>
              </div>
              <Download className="w-5 h-5 text-[#10b981] shrink-0" />
            </a>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#7b8696]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#10b981]" />
          Signed updater artifacts · Open Source MIT
        </span>
        <button
          type="button"
          onClick={onOpenChangelog}
          className="hover:text-white transition-colors cursor-pointer"
        >
          View all releases &amp; changelog →
        </button>
      </div>
    </div>
  );

  const androidCard = (
    <div
      key="android"
      id="android"
      className="p-6 sm:p-8 rounded-3xl bg-white/[0.03] border border-white/[0.09] space-y-5 scroll-mt-20"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div className="flex items-center gap-3">
          <Smartphone className="w-5 h-5 text-[#10b981]" />
          <div>
            <div className="text-base font-bold text-white">Android (APK)</div>
            <div className="text-xs text-[#7b8696]">
              Android 8.0+ · Background &amp; lock-screen playback
            </div>
          </div>
        </div>
        {release && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10b981]/15 border border-[#10b981]/30 text-xs font-bold text-[#34d399]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {release.tag_name}
          </span>
        )}
      </div>

      {apkAsset ? (
        <a
          href={apkAsset.browser_download_url}
          className="flex items-center justify-between p-5 rounded-2xl bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] transition-colors"
        >
          <div className="space-y-1">
            <div className="text-sm font-extrabold">Android App (.apk)</div>
            <div className="text-xs font-semibold opacity-80">
              ARM64 (Android 8.0+) · {formatMb(apkAsset.size)}
            </div>
          </div>
          <Download className="w-5 h-5 shrink-0" />
        </a>
      ) : (
        <a
          href="https://github.com/ayoubanlouf/Furqaan/releases/latest"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-white text-sm font-bold transition-colors"
        >
          <Download className="w-4 h-4 text-[#10b981]" />
          Download Android APK from GitHub Releases
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}

      <p className="text-xs text-[#7b8696]">
        After downloading, tap Open on the APK and allow &ldquo;Install unknown
        apps&rdquo; for your browser if prompted.
      </p>
    </div>
  );

  return (
    <div className="w-full max-w-4xl mx-auto px-6 py-14 space-y-8">
      <div className="text-center space-y-4">
        <img
          src="/furqaan-icon.svg"
          alt="Furqaan"
          className="w-16 h-16 mx-auto rounded-2xl shadow-lg"
        />
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          Download Furqaan
        </h1>
        <p className="text-sm sm:text-base text-[#9aa4b2] max-w-xl mx-auto">
          Lightweight native apps for Windows and Android powered by Rust &amp;
          Tauri — with offline listening and built-in updates.
        </p>
      </div>

      {isAndroidVisitor
        ? [androidCard, windowsCard]
        : [windowsCard, androidCard]}
    </div>
  );
};
