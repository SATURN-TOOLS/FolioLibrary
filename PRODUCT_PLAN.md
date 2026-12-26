# Personal Creative Library — Product Plan, Design System & Architecture

> **Scope & Safety Note:** This document and the accompanying clickable prototype (`prototype/index.html`) are design deliverables only. No personal files have been inspected, moved, renamed, or modified, and the prototype simulates all file operations in memory.

---

## 1. Product Vision & Requirements

A calm, fast, Windows-friendly personal library desktop application that indexes scattered creative files in place, lets you search, tag, and preview supported formats inside the app, and provides a safe, transparent **Organize Everything** workflow when you are ready to consolidate files into a clean folder structure.

### 1.1 Functional Requirements

| Area | Requirement | Priority |
| :--- | :--- | :--- |
| **Non-Destructive Adding** | Adding files or folders creates index entries only; original files are never moved, renamed, or altered during import. | **P0 (V1)** |
| **Standalone File Import** | Drag-and-drop or file picker for standalone files: Images (`PNG`, `JPG/JPEG`, `GIF`, `WebP`, `SVG`), Documents (`PDF`), Comics (`CBR`, `CBZ`), Audio (`MP3`, `WAV`, `FLAC`, `M4A`), and `Other`. | **P0 (V1)** |
| **Website Project Folder Import** | Folder picker adds a website project as a single library entry while preserving its internal folder structure (`index.html`, `css/`, `js/`, `assets/`). | **P0 (V1)** |
| **Auto-Categorization & Override** | Automatically classify added items into `Images`, `Documents`, `Comics`, `Audio`, `Websites/Projects`, or `Other`, with manual category override in the inspector. | **P0 (V1)** |
| **Scan Progress & Error Reporting** | Live scan/add progress indicator with explicit, actionable errors for unsupported, missing, or unreadable files. | **P0 (V1)** |
| **Dashboard & Navigation** | Global search, category/status/tag filters, Grid/List toggle, collapsible Details/Preview inspector, and utility widgets (Total Items, Counts by Type, Storage Used, Recently Added, Favorites, Missing Files, Scan Status, Recent Activity, Quick Category Paths). No filler charts. | **P0 (V1)** |
| **Metadata & Curation** | Tags, notes, and favorites persisted per item in the library catalog. | **P0 (V1)** |
| **Image & PDF Previews** | In-app viewer for `PNG`, `JPG/JPEG`, `GIF`, `WebP`, `SVG` (zoom/pan) and multi-page `PDF` preview (page jump, zoom). | **P0 (V1)** |
| **Comic Reader** | Book-like reader for `CBZ` (and `CBR`) supporting **Single-Page**, **Double-Page**, and **Vertical-Scroll** reading modes. | **P0 (V1)** (`CBZ`), **P1** (`CBR`/RAR5) |
| **Audio Player** | In-app player for `MP3`, `WAV`, `FLAC`, `M4A` with play/pause, scrub bar, volume, next/prev, and embedded track metadata. | **P0 (V1)** |
| **Website Project Summary & Preview** | Project summary (entry file, asset counts, folder tree, stack hints) and sandboxed preview; clearly distinguishes **Local Project**, **Saved Snapshot**, and **Live Website**. | **P0 (V1)** |
| **Other File Card** | Honest metadata card showing name, extension, location, size, modified date, and available metadata without implying universal preview support. | **P0 (V1)** |
| **Organize Everything (Settings)** | Guided 3-step consolidation: choose destination, preview folder structure & every move, resolve filename conflicts, warn that files will be moved, show progress/successes/failures, provide recovery/undo guidance, and safely handle interruptions/re-runs without duplicates or repeated nesting. | **P0 (V1)** |
| **Visual Polish & Accessibility** | Light and Dark themes, subtle glassmorphism with strong text contrast, smooth restrained transitions, and a **Reduced Motion** toggle. | **P0 (V1)** |

### 1.2 Prioritized First-Release (V1) Scope

- **Included in V1:**
  - SQLite-backed non-destructive catalog + background file scanner + missing-file detector.
  - Drag-and-drop + file/folder pickers with error reporting.
  - Dashboard, global search, category views, Grid/List, collapsible Inspector (tags, notes, favorites, category override).
  - Previews: Images (`PNG/JPG/GIF/WebP/SVG`), `PDF` (`pdf.js`), `CBZ` comic reader (single/double/vertical), Audio (`MP3/WAV/FLAC/M4A`), Website Project summary + sandboxed preview, Other file card.
  - Settings: Light/Dark theme, Reduced Motion toggle, and **Organize Everything** with dry-run preview, conflict resolution, move journal, and idempotent re-runs.
- **Deferred to V1.1 / V2:**
  - `CBR` (RAR4/RAR5) native extraction (requires bundling or invoking a compatible unrar/7z decoder with clear licensing).
  - Proprietary design file previews (`PSD`, `AI`, `FIG` thumbnails)—treated as `Other` or `Images` metadata cards in V1.
  - Live filesystem watcher (auto-detecting external renames in real time) and smart auto-tagging.

---

## 2. Main User Flows

1. **Add Standalone Files (In-Place Indexing)**
   - User clicks **+ Add Files** or drags files onto the window.
   - App scans selected files, shows a progress bar, auto-categorizes by extension/MIME, generates thumbnails in cache, and logs any unsupported/missing/unreadable files in a clear summary banner.
   - Original files remain untouched in their source folders.

2. **Add Website Project Folder**
   - User clicks **+ Add Website Folder** and selects a root directory (e.g., `portfolio-v3`).
   - App inspects the folder for `index.html`, `package.json`, stylesheets, scripts, and assets, preserving the internal directory tree.
   - User confirms or adjusts whether the folder is a **Local Project** (editable source) or **Saved Snapshot** (archived web page). It appears as one entry under **Websites/Projects**.

3. **Browse, Search, Curate & Preview**
   - From **Dashboard**, user sees totals, storage used, missing files, recent activity, and quick paths into categories.
   - Clicking a category or typing in **Global Search** filters the Grid/List view.
   - Selecting an item opens the **Inspector** to edit tags, notes, favorite status, or override category. Clicking **Open Preview** launches the dedicated viewer (Comic Reader, PDF Viewer, Audio Player, Image Viewer, Website Summary, or Other Card).

4. **Organize Everything (Settings)**
   - User opens **Settings → Organize Everything**.
   - **Step 1 (Destination):** Chooses target root (e.g., `D:\CreativeLibrary`) and reviews the explicit notice that files will be **moved** from their current locations.
   - **Step 2 (Dry-Run & Conflicts):** Reviews the proposed folder tree (`Images`, `Documents`, `Comics`, `Audio`, `Websites_Projects`, `Other`), every `source → destination` move, items already in the destination (marked `Skip — Already Organized`), and filename conflicts with per-item or batch resolution (`Rename with suffix`, `Skip`, `Replace`).
   - **Step 3 (Execute & Recover):** Runs moves with live progress, successes, and failures. If interrupted or if any move fails, a **Move Journal** provides exact recovery/undo steps, and re-running recognizes already-moved files without duplicating or nesting folders.

---

## 3. Design System & Tokens (Light & Dark Themes)

### 3.1 Aesthetic Direction
- **Calm, Windows-Native Glassmorphism:** Translucent navigation rail, top bar, inspector, and modal surfaces using `backdrop-filter: blur(16px) saturate(140%)`, subtle 1px hairline borders, and soft elevation shadows—paired with high-contrast text (`≥ 4.5:1` WCAG AA) so metadata stays crisp.
- **Typography:** `'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif` for UI; `'Cascadia Code', 'Consolas', monospace` for file paths, extensions, and technical metadata.
- **Spacing & Radii:** `4px` base unit; `8px` / `12px` / `16px` / `24px` layout rhythm; `8px` control radius, `12px` card radius, `16px` modal radius.

### 3.2 Color & Surface Tokens

| Token | Light Theme | Dark Theme | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F3F5F9` | `#0F1218` | App window backdrop with subtle ambient gradient |
| `--surface-glass` | `rgba(255, 255, 255, 0.72)` | `rgba(24, 29, 39, 0.74)` | Sidebar, top bar, inspector, modals (`blur(16px)`) |
| `--surface-card` | `rgba(255, 255, 255, 0.88)` | `rgba(31, 37, 49, 0.86)` | Item cards, dashboard widgets |
| `--surface-elevated` | `#FFFFFF` | `#242B38` | Popovers, active inputs, dropdowns |
| `--border-hairline` | `rgba(15, 23, 42, 0.09)` | `rgba(255, 255, 255, 0.09)` | 1px subtle panel and card borders |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Headings, file titles, primary values |
| `--text-secondary` | `#475569` | `#94A3B8` | Metadata, paths, secondary labels |
| `--accent-primary` | `#0067C0` (Windows Blue) | `#4CC2FF` | Primary buttons, active nav, focus rings |
| `--status-success` | `#107C10` | `#6CCB5F` | Scan complete, moves succeeded |
| `--status-warning` | `#9D5D00` | `#FCE100` | Filename conflicts, missing files |
| `--status-danger` | `#C42B1C` | `#FF99A4` | Unreadable files, failed moves |

### 3.3 Motion & Reduced Motion Guidance
- **Standard Transitions:** `160ms–220ms cubic-bezier(0.2, 0.8, 0.2, 1)` for panel expand/collapse, hover elevation, modal open/close, and selection highlights.
- **Performance Rule:** Animate only `transform` and `opacity` (GPU-composited properties); avoid animating `backdrop-filter`, `width`, or `box-shadow` on large lists.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` AND provide an in-app **Reduced Motion** toggle in Settings/Top Bar that sets transition/animation durations to `0ms` and disables smooth-scroll animations.

---

## 4. Technology Recommendation & Architecture

### 4.1 Tauri 2 (Rust + TypeScript UI) vs. WinUI 3 (C# / .NET)

| Dimension | Tauri 2 (Rust Backend + TypeScript UI) | WinUI 3 (C# + Windows App SDK) |
| :--- | :--- | :--- |
| **UI Rendering Engine** | **WebView2** (Edge/Chromium) via `WRY` and `TAO` windowing. | **Native XAML + Windows Composition** visual tree. |
| **Native Windows Materials** | Custom CSS glassmorphism (`backdrop-filter`) + optional Win32 Mica/Acrylic hooks. | First-class native `MicaBackdrop` & `DesktopAcrylicBackdrop` with automatic OS battery/transparency fallbacks. |
| **File I/O & Indexing** | Rust (`tokio`, `walkdir`, `blake3`, `rusqlite`) excels at safe, concurrent scanning and hashing. | .NET 8/9 (`System.IO`, `Parallel.ForEachAsync`, `Microsoft.Data.Sqlite`) is also fast and mature on Windows. |
| **Binary Size & Memory** | Small installer (~10–15 MB) reusing OS WebView2; moderate RAM. | Larger runtime if self-contained (~50–80 MB) or framework-dependent; low-to-moderate RAM. |
| **Preview Ecosystem** | Rich web ecosystem (`pdf.js`, HTML5 `<audio>`, `<canvas>`/`<img>`, sandboxed `<iframe>` for local sites). | Requires embedding WebView2 anyway for SVG, HTML/website previews, or complex PDF rendering. |

#### Plain-Language Note on Rust & UI Smoothness
**Rust does not automatically make UI animations smooth.** In Tauri 2, Rust handles background work—scanning folders, reading file headers, computing hashes, querying SQLite, and moving files—without freezing the app. However, **UI smoothness depends entirely on the frontend**: how efficiently the TypeScript UI renders DOM nodes, uses list virtualization for thousands of items, avoids layout thrashing, and sticks to GPU-composited CSS (`transform`/`opacity`) inside WebView2.

#### Recommendation: **Tauri 2 (Rust Backend + TypeScript/React UI)**
Because this app centers on **rich media previews** (SVG, PDF, CBZ comic reader, audio player, and local website project previews) plus a **bespoke translucent glassmorphism UI**, Tauri 2 avoids embedding a second browser engine inside WinUI 3 just to render HTML/SVG/PDF previews. Rust gives us a rock-solid, memory-safe engine for indexing and journaled file moves, while TypeScript/CSS gives rapid iteration on the reader modes and dashboard.

**Sources:**
- Tauri v2 Architecture & WebView2/TAO/WRY: [Tauri v2 Architecture Docs](https://v2.tauri.app/concept/architecture/) | [Tauri v2 Process & IPC Model](https://v2.tauri.app/concept/inter-process-communication/)
- WinUI 3 & Windows App SDK System Backdrops (Mica/Acrylic): [Microsoft Learn — Materials & Mica/Acrylic in Windows Apps](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) | [Microsoft Learn — WinUI 3 Overview](https://learn.microsoft.com/en-us/windows/apps/winui/winui3/)

### 4.2 Proposed System Architecture

1. **Cataloging & Indexing (`rusqlite` in WAL mode)**
   - **Tables:** `items` (id, canonical_path, name, extension, category, auto_category, size_bytes, mtime, content_hash, is_favorite, notes, is_missing, project_kind, entry_file), `tags`, `item_tags`, `activity_log`, `move_journal`.
   - **In-Place Scanning:** Walk selected files/folders on a background thread pool; compute fast partial hash (first + last 64 KB) + full BLAKE3 hash for conflict/duplicate detection; emit progress events to UI.
   - **Website Projects:** Stored as a single `items` row with `category = 'websites'` and a serialized/indexed child tree (`project_entries`) so internal paths stay intact.

2. **Previews & Caching**
   - **Thumbnail Cache:** `%LOCALAPPDATA%\PersonalLibrary\cache\thumbnails\<blake3_prefix>.webp` generated lazily via Rust `image` crate and served via Tauri's custom asset protocol.
   - **Viewers:**
     - Images: Native `<img>` / zoomable canvas.
     - PDF: `pdf.js` in WebView2 with page-by-page lazy rendering.
     - Comics (`CBZ`): Rust `zip` crate extracts page list; streams individual page images on demand into Single/Double/Vertical reader.
     - Audio: HTML5 `<audio>` + Rust `lofty` crate for ID3/FLAC/M4A metadata & album art.
     - Website Projects: Static metadata summary + optional sandboxed `<iframe>` (`sandbox="allow-scripts"` or static-only) with clear **Local Project** vs **Saved Snapshot** badge.

3. **Safe Move Operations ("Organize Everything")**
   - **Dry-Run Planner:** Computes `target_path = <destination>\<Category>\<filename_or_project_folder>`.
   - **Idempotency Guard:** Before planning a move, checks if `canonical_path` is already inside `<destination>\<Category>\`. If so, marks it `Already Organized (Skip)`—preventing duplicate copies or nested `Images\Images\...` paths on repeat runs.
   - **Write-Ahead Move Journal:** Before moving each item, writes `{ move_id, item_id, source_path, dest_path, status: 'pending', timestamp }` to SQLite + a human-readable JSON recovery log in `<destination>\.library_move_journal.json`.
   - **Atomic / Verified Execution:**
     - Same drive: `std::fs::rename` (instant metadata move).
     - Cross-drive: Copy to `.tmp` in destination → verify byte count + BLAKE3 hash → rename `.tmp` to final → delete source → update catalog `canonical_path` and mark journal `completed`.
   - **Recovery:** On startup or re-run, any `pending` journal entries are inspected: incomplete `.tmp` files are cleaned up, and completed moves whose DB update was interrupted are reconciled.

---

## 5. Risks & Unanswered Decisions

1. **CBR (RAR) Licensing & Support:** RAR5 extraction requires `unrar` (freeware, non-OSI) or `7z`. **Decision needed:** Ship `CBZ` natively in V1 and invoke user-installed 7-Zip/UnRAR or bundle a permissive decoder in V1.1?
2. **Large Library Performance (10,000+ items):** WebView2 DOM rendering can stutter without strict list/grid virtualization (`@tanstack/react-virtual`). Must be enforced from day one.
3. **Website Project Security:** Opening a downloaded local HTML/JS project in an iframe can execute local scripts. Need a strict CSP/sandbox policy and explicit user toggle before running JS in local previews.
4. **Cross-Volume Interruptions & Locked Files:** Files open in another app (e.g., Photoshop or a media player) will fail `rename` on Windows with sharing violations. The Move Journal must mark them `failed (file in use)` and continue safely.
5. **Category Folder Naming:** Confirm exact folder names on disk (e.g., `Websites_Projects` vs `Websites & Projects`) and whether user-defined subfolders (like `Images/2026/`) are needed later.

---

## 6. What Should Be Built First (Recommended Build Order)

1. **Milestone 1 — Core Catalog & Safe Scanner (Weeks 1–2):**
   Initialize Tauri 2 + SQLite WAL schema, build the non-destructive file/folder scanner with progress & error reporting, implement Dashboard + Category Grid/List + Inspector (tags, notes, favorites, category override).
2. **Milestone 2 — Previews & Readers (Weeks 3–4):**
   Add thumbnail caching, Image viewer, `PDF` viewer, `CBZ` comic reader (single/double/vertical), Audio player, Website Project summary/sandboxed preview, and Other file cards.
3. **Milestone 3 — Organize Everything Engine (Weeks 5–6):**
   Build the dry-run planner, conflict resolution UI, idempotency guard, write-ahead Move Journal, cross-drive verified mover, and recovery/undo viewer.
