import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TopBar } from "../TopBar";
import { LanguageProvider } from "../../i18n";

const baseProps = {
  canGoBack: false,
  canGoForward: false,
  activeView: { kind: "home" } as const,
  globalQuery: "",
  offlineMode: false,
  activeDownloadsCount: 0,
  rightPanelOpen: false,
  onBack: vi.fn(),
  onForward: vi.fn(),
  onNavigate: vi.fn(),
  onGlobalQueryChange: vi.fn(),
  onToggleOfflineMode: vi.fn(),
  onToggleRightPanel: vi.fn(),
  onOpenSettings: vi.fn(),
};

describe("TopBar platform controls", () => {
  const originalUa = navigator.userAgent;

  afterEach(() => {
    Object.defineProperty(navigator, "userAgent", {
      value: originalUa,
      configurable: true,
    });
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });

  it("hides Windows minimize/maximize/close buttons on Android Tauri", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
      configurable: true,
    });
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};

    render(
      <LanguageProvider>
        <TopBar {...baseProps} />
      </LanguageProvider>
    );

    expect(screen.queryByLabelText("Minimize")).toBeNull();
    expect(screen.queryByLabelText("Maximize")).toBeNull();
    expect(screen.queryByLabelText("Close")).toBeNull();
  });

  it("shows window controls on Windows Desktop Tauri", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      configurable: true,
    });
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};

    render(
      <LanguageProvider>
        <TopBar {...baseProps} />
      </LanguageProvider>
    );

    expect(screen.getByLabelText("Minimize")).toBeInTheDocument();
    expect(screen.getByLabelText("Maximize")).toBeInTheDocument();
    expect(screen.getByLabelText("Close")).toBeInTheDocument();
  });
});
