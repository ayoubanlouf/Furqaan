import React from "react";
import {
  ArrowRight,
  Download,
  Globe,
  Headphones,
  ListMusic,
  Palette,
  Search,
  ShieldCheck,
  WifiOff,
} from "lucide-react";

interface WebsiteHomePageProps {
  onOpenPlayer: () => void;
  onOpenDownload: () => void;
}

const FEATURES = [
  {
    icon: Headphones,
    title: "320+ Reciters & 114 Surahs",
    desc: "Browse and stream a comprehensive Quran audio catalog with multiple Moshafs and Riwayat per reciter.",
  },
  {
    icon: WifiOff,
    title: "Offline Listening",
    desc: "Download individual surahs, entire playlists, or a reciter's full 114 surahs for uninterrupted offline playback.",
  },
  {
    icon: ListMusic,
    title: "Playlists, Favorites & Queue",
    desc: "Create custom playlists, pin favorite reciters, reorder your queue, and resume right where you left off.",
  },
  {
    icon: Search,
    title: "Smart Multilingual Search",
    desc: "Search surahs and reciters in English or Arabic with typo- and transliteration-tolerant matching.",
  },
  {
    icon: Palette,
    title: "Themes & Languages",
    desc: "Mix Obscure, Dark, and Light surfaces with 6 accent colors in English, العربية (RTL), and Français.",
  },
  {
    icon: ShieldCheck,
    title: "Lightweight & Private",
    desc: "Zero ads, zero tracking, and all your playlists and listening history stay locally on your device.",
  },
];

export const WebsiteHomePage: React.FC<WebsiteHomePageProps> = ({
  onOpenPlayer,
  onOpenDownload,
}) => {
  return (
    <div className="w-full max-w-6xl mx-auto px-6">
      {/* Hero Section */}
      <section className="py-20 sm:py-28 max-w-3xl mx-auto text-center space-y-7">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-semibold text-[#cbd5e1]">
          <Globe className="w-3.5 h-3.5 text-[#10b981]" />
          Open Source · Ad-Free · Desktop &amp; Web
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
          Listen to the Quran,{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] via-[#34d399] to-[#f59e0b]">
            anywhere.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#9aa4b2] max-w-2xl mx-auto leading-relaxed">
          Furqaan is a fast, lightweight Quran audio player with 320+ reciters,
          all 114 surahs, offline listening, and custom playlists — built for
          focused, distraction-free recitation.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <button
            type="button"
            onClick={onOpenPlayer}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] text-sm font-extrabold transition-all cursor-pointer shadow-xl shadow-[#10b981]/25"
          >
            Open Web Player
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenDownload}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.12] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#10b981]" />
            Download App (Windows &amp; Android)
          </button>
        </div>

        <div className="pt-1">
          <a
            href="https://github.com/ayoubanlouf/Furqaan"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#7b8696] hover:text-[#cbd5e1] underline underline-offset-4 transition-colors"
          >
            View source code on GitHub (MIT License)
          </a>
        </div>
      </section>

      {/* Core Features */}
      <section
        id="features"
        className="scroll-mt-20 py-14 sm:py-20 border-t border-white/[0.06]"
      >
        <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Everything you need to listen daily
          </h2>
          <p className="text-sm text-[#9aa4b2]">
            Designed for speed, clarity, and uninterrupted recitation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-[#10b981]/35 transition-colors space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#10b981]/12 border border-[#10b981]/25 flex items-center justify-center text-[#10b981]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">{f.title}</h3>
                <p className="text-sm text-[#9aa4b2] leading-relaxed">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
