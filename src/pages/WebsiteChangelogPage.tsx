import React, { useEffect, useState } from "react";
import { Download, ExternalLink, History, Loader2, Tag } from "lucide-react";

interface ReleaseAsset {
  name: string;
  browser_download_url: string;
}

interface ReleaseItem {
  id: number;
  tag_name: string;
  name: string;
  published_at: string;
  body?: string;
  html_url: string;
  assets: ReleaseAsset[];
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-white">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic text-[#cbd5e1]">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#34d399] text-xs font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function ReleaseBody({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={keyPrefix} className="space-y-1.5 pl-5 list-disc text-sm text-[#cbd5e1]">
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInline(item)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) {
      flushList(`list-${idx}`);
      return;
    }
    if (line.startsWith("### ")) {
      flushList(`list-${idx}`);
      blocks.push(
        <h3 key={`h3-${idx}`} className="text-sm font-bold text-[#34d399] pt-2">
          {renderInline(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith("## ")) {
      flushList(`list-${idx}`);
      blocks.push(
        <h2 key={`h2-${idx}`} className="text-base font-bold text-white pt-1">
          {renderInline(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2));
    } else {
      flushList(`list-${idx}`);
      blocks.push(
        <p key={`p-${idx}`} className="text-sm text-[#cbd5e1] leading-relaxed">
          {renderInline(line)}
        </p>
      );
    }
  });
  flushList("list-end");

  return <div className="space-y-2.5">{blocks}</div>;
}

export const WebsiteChangelogPage: React.FC = () => {
  const [releases, setReleases] = useState<ReleaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("https://api.github.com/repos/ayoubanlouf/Furqaan/releases")
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json() as Promise<ReleaseItem[]>;
      })
      .then((data) => {
        if (active) {
          setReleases(Array.isArray(data) ? data : []);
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

  return (
    <div className="max-w-4xl mx-auto px-6 py-14 space-y-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-semibold text-[#10b981]">
          <History className="w-3.5 h-3.5" />
          Release History
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          Changelog
        </h1>
        <p className="text-sm sm:text-base text-[#9aa4b2]">
          Every version, improvement, and fix shipped to Furqaan.
        </p>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#9aa4b2]">
          <Loader2 className="w-4 h-4 animate-spin text-[#10b981]" />
          Loading releases...
        </div>
      ) : error || releases.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center space-y-4">
          <p className="text-sm text-[#9aa4b2]">
            View the full release history directly on GitHub Releases.
          </p>
          <a
            href="https://github.com/ayoubanlouf/Furqaan/releases"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#10b981] text-[#051b14] text-sm font-bold"
          >
            Open GitHub Releases
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          {releases.map((rel, idx) => {
            const exe = rel.assets.find((a) => a.name.endsWith(".exe"));
            const apk = rel.assets.find((a) => a.name.endsWith(".apk"));
            const dateStr = rel.published_at
              ? new Date(rel.published_at).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })
              : "";
            return (
              <article
                key={rel.id}
                className="p-6 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10b981]/15 border border-[#10b981]/30 text-xs font-bold text-[#34d399]">
                      <Tag className="w-3 h-3" />
                      {rel.tag_name}
                    </span>
                    {idx === 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-white/[0.07] text-[11px] font-semibold text-white">
                        Latest
                      </span>
                    )}
                    {dateStr && (
                      <span className="text-xs text-[#7b8696]">{dateStr}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {exe && (
                      <a
                        href={exe.browser_download_url}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] text-xs font-semibold text-white transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#10b981]" />
                        .exe
                      </a>
                    )}
                    {apk && (
                      <a
                        href={apk.browser_download_url}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] text-xs font-semibold text-white transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#10b981]" />
                        .apk
                      </a>
                    )}
                    <a
                      href={rel.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#9aa4b2] hover:text-white"
                    >
                      GitHub
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {rel.body ? (
                  <ReleaseBody markdown={rel.body} />
                ) : (
                  <p className="text-sm text-[#9aa4b2]">
                    {rel.name || rel.tag_name}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
