import { afterEach, describe, expect, it, vi } from "vitest";
import { checkForAppUpdate, getClientPlatform } from "../tauriBridge";

describe("getClientPlatform", () => {
  const originalUa = navigator.userAgent;

  afterEach(() => {
    Object.defineProperty(navigator, "userAgent", {
      value: originalUa,
      configurable: true,
    });
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });

  it("detects web-android when running in Android browser", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
      configurable: true,
    });
    expect(getClientPlatform()).toBe("web-android");
  });

  it("detects android-tauri when running in Tauri on Android", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
      configurable: true,
    });
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    expect(getClientPlatform()).toBe("android-tauri");
  });

  it("detects desktop-tauri when running in Tauri on Windows", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      configurable: true,
    });
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
    expect(getClientPlatform()).toBe("desktop-tauri");
  });

  it("detects web-desktop in desktop browser", () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      configurable: true,
    });
    expect(getClientPlatform()).toBe("web-desktop");
  });

  it("checks Android updates via Tauri invoke command without CORS fetch", async () => {
    Object.defineProperty(navigator, "userAgent", {
      value: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
      configurable: true,
    });
    const invokeMock = vi.fn().mockResolvedValue(JSON.stringify({ version: "99.0.0" }));
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {
      invoke: invokeMock,
    };

    const res = await checkForAppUpdate();
    expect(invokeMock).toHaveBeenCalledWith("check_android_update", {}, undefined);
    expect(res.available).toBe(true);
    expect(res.version).toBe("99.0.0");
  });
});
