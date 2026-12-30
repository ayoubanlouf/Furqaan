import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";

export type WebsiteRoute = "home" | "download" | "changelog" | "about" | "play";

interface WebsiteLayoutProps {
  activeRoute: WebsiteRoute;
  onNavigate: (path: "/" | "/download" | "/changelog" | "/about" | "/play", hash?: string) => void;
  children: React.ReactNode;
}

export const WebsiteLayout: React.FC<WebsiteLayoutProps> = ({
  activeRoute,
  onNavigate,
  children,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 16);
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const linkClass = (route: WebsiteRoute) =>
    `text-sm font-medium transition-colors cursor-pointer ${
      activeRoute === route
        ? "text-[#34d399] font-semibold"
        : "text-[#9aa4b2] hover:text-white"
    }`;

  return (
    <div
      ref={scrollRef}
      id="website-scroll"
      className="h-screen supports-[height:100dvh]:h-[100dvh] overflow-y-auto bg-[#090c10] text-[#f3f5f8] flex flex-col selection:bg-[#10b981]/30"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 45% at 50% -10%, rgba(16, 185, 129, 0.14) 0%, rgba(245, 158, 11, 0.04) 45%, transparent 75%)",
      }}
    >
      {/* Seamless Navbar at top; glass + border appears on scroll */}
      <header
        className={`sticky top-0 z-40 w-full border-b transition-all duration-200 ${
          scrolled
            ? "backdrop-blur-md bg-[#090c10]/85 border-white/[0.07]"
            : "bg-transparent border-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <img
              src="/furqaan-icon.svg"
              alt="Furqaan"
              className="w-9 h-9 rounded-xl shrink-0"
            />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Furqaan
            </span>
          </button>

          <nav className="flex items-center gap-3 sm:gap-6">
            <button
              type="button"
              onClick={() => onNavigate("/", "#features")}
              className="hidden sm:inline text-sm font-medium text-[#9aa4b2] hover:text-white transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/download")}
              className={`hidden sm:inline ${linkClass("download")}`}
            >
              Download
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/about")}
              className={`hidden md:inline ${linkClass("about")}`}
            >
              About
            </button>
            <a
              href="https://github.com/ayoubanlouf/Furqaan"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline text-sm font-medium text-[#9aa4b2] hover:text-white transition-colors"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={() => onNavigate("/play")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#10b981] hover:bg-[#0ea572] text-[#051b14] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-lg shadow-[#10b981]/20"
            >
              Open Web Player
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="sm:hidden p-2 rounded-xl bg-white/[0.06] border border-white/[0.1] text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </nav>
        </div>
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-white/[0.07] bg-[#090c10]/95 backdrop-blur-xl px-6 py-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate("/", "#features");
              }}
              className="text-left text-sm font-medium text-[#9aa4b2] hover:text-white cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate("/download");
              }}
              className={`text-left ${linkClass("download")}`}
            >
              Download
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate("/changelog");
              }}
              className={`text-left ${linkClass("changelog")}`}
            >
              Changelog
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate("/about");
              }}
              className={`text-left ${linkClass("about")}`}
            >
              About
            </button>
            <a
              href="https://github.com/ayoubanlouf/Furqaan"
              target="_blank"
              rel="noreferrer"
              className="text-left text-sm font-medium text-[#9aa4b2] hover:text-white"
            >
              GitHub
            </a>
          </div>
        )}
      </header>

      <main className="flex-1 w-full">{children}</main>

      {/* Footer */}
      <footer className="w-full border-t border-white/[0.06] mt-12">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7b8696]">
          <div className="flex items-center gap-2.5">
            <img src="/furqaan-icon.svg" alt="" className="w-5 h-5 rounded-md" />
            <span>Furqaan · Open Source (MIT License)</span>
          </div>
          <div className="flex items-center gap-5 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => onNavigate("/download")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Download
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/changelog")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Changelog
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/about")}
              className="hover:text-white transition-colors cursor-pointer"
            >
              About &amp; Privacy
            </button>
            <a
              href="https://github.com/ayoubanlouf/Furqaan"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
