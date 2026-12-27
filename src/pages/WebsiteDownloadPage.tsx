import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Monitor,
  ShieldCheck,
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
  onBackHome: () => void;
  onOpenPlayer: () => void;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const WebsiteDownloadPage: React.FC<WebsiteDownloadPageProps> = ({
  onBackHome,
  onOpenPlayer,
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

  return (
    <div
      className="min-h-screen bg-[#090c10] text-[#f3f5f8] flex flex-col"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 40% at 50% -10%, rgba(16, 185, 129, 0.14) 0%, transparent 70%)",
      }}
    >
      {/* Header */}
      <header className="w-full max-w-5xl mx-auto px-6 h-20 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#9aa4b2] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Furqaan
        </button>

        <button
          type="button"
          onClick={onOpenPlayer}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] text-sm font-bold transition-colors cursor-pointer"
        >
          Open Web Player
          <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-6 py-12 space-y-10">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#10b981]/12 border border-[#10b981]/35 flex items-center justify-center">
            <img src="/furqaan-icon.svg" alt="Furqaan" className="w-10 h-10" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Download Furqaan for Windows
          </h1>
          <p className="text-sm sm:text-base text-[#9aa4b2] max-w-xl mx-auto">
            Lightweight native desktop app powered by Rust &amp; Tauri. Install
            once — built-in auto-updates keep you current automatically.
          </p>
        </div>

        {/* Download Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.03] border border-white/[0.09] space-y-6">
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
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10b981]/15 border border-[#10b981]/30 text-xs font-bold text-[#34d399]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Latest: {release.tag_name}
              </span>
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
                  className="flex items-center justify-between p-5 rounded-2xl bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] transition-colors group"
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
            <a
              href="https://github.com/ayoubanlouf/Furqaan/releases"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors inline-flex items-center gap-1"
            >
              All releases &amp; changelog
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </main>
    </div>
  );
};
