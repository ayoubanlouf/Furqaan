<div align="center">
  <img src="public/furqaan-icon.svg" width="96" height="96" alt="Furqaan Logo" />
  <h1>Furqaan</h1>
  <p><strong>A lightweight, Spotify-inspired Quran audio player built with Rust (Tauri v2) and React.</strong></p>
  <p>
    <a href="https://github.com/ayoubanlouf/Furqaan/releases/latest">Download for Windows</a> •
    <a href="#features">Features</a> •
    <a href="#keyboard-shortcuts">Shortcuts</a> •
    <a href="#development">Development</a>
  </p>
</div>

---

![Furqaan Desktop Preview](docs/preview.png)

## Features

- **246+ Reciters & 114 Surahs:** Full catalog powered by MP3Quran.net (plus QuranicAudio in desktop mode), complete with multiple *Moshafs / Riwayat* per reciter and **225+ curated reciter portraits** bundled locally.
- **3-Column Bento Workspace:** Resizable **Your Library** sidebar, responsive **Home / Search / Reciter / Playlist** center view, and toggleable **Now Playing & Queue** inspector panel.
- **3-Level Offline Downloads:** Concurrent Rust download manager (`reqwest` + `tokio`) for downloading a **single surah**, an **entire playlist**, or **all 114 surahs** of a reciter—stored locally with SQLite persistence.
- **Auto-Offline Detection:** Automatically switches to Offline Mode when disconnected and verifies connectivity before switching back online.
- **2-Axis Theme System:** Mix and match **3 Surface Modes** (*Obscure*, *Dark*, *Light*) with **6 Accent Colors** (*Emerald*, *Gold*, *Crimson*, *Sapphire*, *Violet*, *Teal*).
- **Phonetic & Fuzzy Search:** Instant English/Arabic search with smart closest-match suggestions (e.g., `luhaidan` → *Mohammed Al-Lohaidan*, `yaseen` → *Ya-Sin*).
- **Native Windows Integration:** Custom frameless dark titlebar, **System Tray** background playback, **Launch on Startup**, **Minimize to Tray on Close**, single-instance lock, and automatic updates via GitHub Releases.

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
