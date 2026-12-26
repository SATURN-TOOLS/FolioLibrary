<div align="center">
  <img src="icon.png" alt="Folio Logo" width="84" />
  <h1>Folio — Personal Creative Library</h1>
  <p><strong>Find, preview, and organize your images, PDFs, comics, videos, movies, music, and website projects in one private Windows app.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0067C0?style=flat-square&logo=windows" alt="Windows" />
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local-0e7a0d?style=flat-square" alt="100% Local" />
    <img src="https://img.shields.io/badge/Database-SQLite-003B57?style=flat-square&logo=sqlite" alt="SQLite" />
    <img src="https://img.shields.io/badge/By-Saturn--Tool-5865F2?style=flat-square" alt="Saturn-Tool" />
  </p>
</div>

---

## ✨ Why Folio?

Creative files end up scattered across Downloads, Desktop, external drives, and project folders. **Folio** indexes your files in place—without moving or altering them—and gives you a clean, Explorer-style workspace with built-in viewers and safe organization tools.

- **100% Local & Private:** Runs strictly on `127.0.0.1` with a local SQLite catalog (`.folio-data/folio.sqlite`). Zero cloud uploads, zero tracking.
- **Non-Destructive Indexing:** Adding files via the Windows Explorer picker keeps them in their original folders.

---

## 🚀 Key Features

### 📁 Clean Explorer-Style Library
- **2-Level Folder Organization:** Create **Main Folders** and **Subfolders** inside every category (`Images`, `Documents`, `Comics`, `Audio`, `Videos`, `Movies`, `Websites/Projects`, `Other`).
- **Drag & Drop + Cut/Copy/Paste:** Drag files directly onto folders, or use **Edit** mode for multi-select **Move**, **Copy**, **Remove**, and **Delete**.
- **Right-Click Context Menu:** Rename on disk, move/copy between folders, or delete files directly from the app.
- **Smart Details Panel:** Auto-opens on file click with a live inline preview, folder selectors, tags, notes, and favorites.
- **Format Filters & Search:** Filter images by `.PNG`, `.JPG/.JPEG`, `.WEBP`, `.GIF`, `.SVG` and search across names, tags, notes, and paths.

### 👁️ Built-In Previews & Readers
- **Images:** Full-screen viewer with mouse-wheel zoom and drag-to-pan (`PNG`, `JPG/JPEG`, `GIF`, `WebP`, `SVG`).
- **PDFs:** Pure-black distraction-free reader with zoom up to **500%**.
- **Comic Books (`CBZ` / `CBR`):** Realistic 3D book reader with **2-Page Book**, **Single Page**, and **Vertical Scroll** modes, 3D page-turn animation, click-to-turn pages, drag-to-pan, and **500%** zoom. *(CBR requires WinRAR installed.)*
- **Videos (`MP4`) & Movies (`MKV`):** Card video thumbnails, built-in player, and quick moving between Videos and Movies.
- **Audio:** Built-in player for `MP3`, `WAV`, `FLAC`, and `M4A`.
- **Website Studio:** Add website project folders while preserving internal structure, browse a collapsible folder tree, edit code with an **Edit** lock, attach live/repo links, set custom preview images, and preview built/static sites (including Vite `dist/` builds).

### 🛡️ Backup & Safe Consolidation
- **Create Backup:** Parallel-copy your entire library into a clean `backup/` directory preserving every category, main folder, subfolder, and a JSON manifest—leaving original files untouched.
- **Organize Everything:** Preview every planned file move and filename conflict before consolidating scattered files into a chosen destination folder.

---

## 📦 Installation

### Option 1: Standalone `.exe` (Recommended)
1. Download `Folio.exe` from the **Releases** page.
2. Double-click `Folio.exe` — no Node.js or extra setup required.

### Option 2: Run from Source
1. Install **Node.js 22+**.
2. Clone this repository and run `Start-Folio.bat`.
3. To build `dist\Folio.exe` yourself, run:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\build-exe.ps1
   ```

---

<div align="center">
  <p>Built by <strong>Saturn-Tool</strong> · Licensed for personal and creative use.</p>
</div>
