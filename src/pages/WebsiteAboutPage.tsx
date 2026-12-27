import React from "react";
import { Code2, Database, HeartHandshake, ShieldCheck } from "lucide-react";

export const WebsiteAboutPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-6 py-14 space-y-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-semibold text-[#10b981]">
          <ShieldCheck className="w-3.5 h-3.5" />
          About &amp; Privacy
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          Built for distraction-free Quran listening
        </h1>
        <p className="text-sm sm:text-base text-[#9aa4b2] leading-relaxed">
          Furqaan is an open-source, lightweight Quran audio player created to
          make listening, organizing playlists, and downloading recitations fast
          and effortless — with zero ads and zero tracking.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <ShieldCheck className="w-5 h-5 text-[#10b981]" />
          <h2 className="text-base font-bold text-white">Privacy First</h2>
          <p className="text-sm text-[#9aa4b2] leading-relaxed">
            Furqaan has no user accounts, no analytics trackers, and no telemetry.
            Your playlists, favorites, history, and settings are stored strictly
            on your own device (SQLite on desktop, local browser storage on web).
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <Database className="w-5 h-5 text-[#10b981]" />
          <h2 className="text-base font-bold text-white">Audio Sources</h2>
          <p className="text-sm text-[#9aa4b2] leading-relaxed">
            Recitations are streamed directly from established public Quran
            archives including <strong>MP3Quran.net</strong>,{" "}
            <strong>QuranicAudio</strong>, and <strong>Way2Quran</strong>.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <Code2 className="w-5 h-5 text-[#10b981]" />
          <h2 className="text-base font-bold text-white">Open Source (MIT)</h2>
          <p className="text-sm text-[#9aa4b2] leading-relaxed">
            Built with React, TypeScript, Tailwind CSS, and Rust (Tauri v2). You
            can inspect the full source code, verify every update, or contribute
            on GitHub.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <HeartHandshake className="w-5 h-5 text-[#10b981]" />
          <h2 className="text-base font-bold text-white">Free Forever</h2>
          <p className="text-sm text-[#9aa4b2] leading-relaxed">
            Furqaan is completely free for everyone with no subscriptions, no
            paywalls, and no advertisements.
          </p>
        </div>
      </div>
    </div>
  );
};
