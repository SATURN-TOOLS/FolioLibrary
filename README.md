# Folio Personal Library

Folio is now a local Windows app with a working catalog and file operations. It runs as a loopback-only local service and opens in Microsoft Edge or your default browser. Your SQLite catalog is stored in `.folio-data\folio.sqlite` in this project; dropped files are staged under `.folio-data\Inbox`.

## Start

1. Install Node.js 22 or newer.
2. Double-click `Start-Folio.bat`.
3. Use **Add Files** or drag single files into the app. Use **Website Folder** for a website project.

The app stores catalog metadata locally. Adding through the native file picker indexes files in their existing locations. Dragging files into the app copies them to Folio's private Inbox before indexing because browser drag-and-drop does not provide the source path to the local service.

## Features in this build

- SQLite-backed catalog, search history, favorites, tags, notes and categories.
- Windows file and folder pickers; automatic extension categories; drag-and-drop file import.
- Image, PDF, audio, CBZ previews and CBR previews when WinRAR is installed.
- Website folder summaries and local HTML preview.
- Organize Everything destination selection, dry-run review, rename-on-conflict behavior, same-drive move and cross-drive copy/verify/move, and a local move journal.
- Light/dark theme, reduced-motion toggle, and expanding recent-search dropdown.

## Notes

- Runtime file operations use Node.js built-in filesystem APIs and its built-in SQLite module. Rust is not installed in this environment, so this runnable build does not claim to use a Rust backend. A Rust/Tauri packaging pass can follow once a Rust toolchain is available.
- The service binds only to `127.0.0.1` and only serves files already indexed in Folio (or inside an indexed website project).
- Cross-volume move verification currently checks the copied file size before deleting the source. Keep a separate backup for irreplaceable material.
- Close Folio by closing the browser. The small background service stops when Windows shuts down; it may remain running until then.
