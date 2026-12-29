<div align="center">
  <img src="public/furqaan-icon.svg" width="96" height="96" alt="Furqaan Logo" />
  <h1>Furqaan</h1>
  <p><strong>A fast, lightweight, ad-free Quran audio player for Windows, Android, and the web.</strong></p>
  <p>
    <a href="https://furqaan-web.vercel.app/play">Open Web Player</a> •
    <a href="https://furqaan-web.vercel.app/download">Download (Windows &amp; Android)</a> •
    <a href="https://furqaan-web.vercel.app">Website</a> •
    <a href="#features">Features</a> •
    <a href="#keyboard-shortcuts">Shortcuts</a> •
    <a href="#development">Development</a>
  </p>
</div>

---

![Furqaan Desktop Preview](docs/preview.png)

## Features

- **320+ Reciters & All 114 Surahs:** Browse and stream from a comprehensive Quran catalog with multiple *Moshafs / Riwayat* per reciter.
- **Offline Listening:** Download individual surahs, entire playlists, or a reciter's full 114 surahs for offline playback, with automatic offline mode when disconnected.
- **Playlists, Favorites & Queue Management:** Create custom playlists, pin favorite reciters and collections, reorder your playback queue, and resume right where you left off.
- **Smart Multilingual Search:** Search by surah or reciter in English or Arabic with typo- and transliteration-tolerant matching.
- **Customizable Themes & Languages:** Choose between *Obscure*, *Dark*, and *Light* surfaces with 6 accent colors, and switch between **English**, **العربية (RTL)**, and **Français**.
- **Cross-Platform Apps:** Native **Windows** desktop app (system tray, media keys, Discord Rich Presence, auto-updates), native **Android** app (background playback, lock-screen controls, offline SQLite storage), and installable **Web Player (PWA)** at [furqaan-web.vercel.app](https://furqaan-web.vercel.app).

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `Ctrl + K` | Focus Search |
| `←` / `→` | Seek ±10 seconds |
| `M` | Mute / Unmute |

## Development

```bash
# Install dependencies
npm install

# Run in desktop dev mode (Tauri + Vite)
npm run tauri dev

# Run tests & typecheck
npm test
npm run build
cd src-tauri && cargo test

# Build Windows installer (.exe / .msi)
npm run tauri build
```

## License

[MIT](LICENSE)
