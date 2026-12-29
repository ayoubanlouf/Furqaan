import { afterEach, describe, expect, it } from "vitest";
import { getClientPlatform } from "../tauriBridge";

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
});
