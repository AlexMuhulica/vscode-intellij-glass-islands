# Changelog

All notable changes to **IntelliJ Glass Islands** will be documented in this file.

## [0.4.1] - 2026-12-27

### Changed
- **Opaque Bottom Panel:** Problems, Output, Debug Console, Terminal, and Ports now use the theme's solid panel color instead of a faint translucent tint, so text is as readable as in the code editor (all transparency presets, Dark and Light).
- **Readable Popups & Notifications:** Model/agent/permission pickers, context menus, tooltips, notifications, and VS Code's own dialogs are now 96% opaque. In a transparent window the backdrop blur cannot hide the text behind them. The Command Palette keeps its frosted glass.

### Fixed
- **Chat Messages Stay Transparent:** Hovering or clicking a chat message no longer paints an opaque dark box behind it.
- **Readable Pinned Prompt:** Chat text now fades out underneath the prompt that stays pinned while scrolling long answers, instead of showing through it.

> **Upgrading from 0.4.0:** Run `IntelliJ Glass Islands: Apply Setup (Islands + Glass)` once, then `Custom UI Style: Reload`, to pick up the new panel color and the pinned prompt script.

## [0.4.0] - 2026-12-27

### Added
- **IntelliJ-style Git Gutter & Rounded Diff Peek Popup:** Rounded `4px` editor Git gutter line flush against code (widening to `6px` across the entire contiguous hunk on hover) and a floating rounded inline diff card automatically sized to 2 lines of context above/below.
- **"Revert Change" for Staged Hunks:** Adds a `Revert Change` button to the inline diff popup toolbar even for already-staged hunks, reverting both the editor text (undoable via `Cmd/Ctrl+Z`) and the Git index while warning safely if unstaged edits overlap.
- **Git Status Priority Over Warnings:** Git file status colors (untracked red, modified blue, added green) now take visual priority over warning yellow in the Explorer and Editor Tabs while errors remain highest priority.
- **Secondary Sidebar (Chat / Agent Sessions) Glass:** Extends translucent glass surfaces and elevated rounded cards for chat inputs and code blocks to the right sidebar in Dark and Light modes.
- **IntelliJ-style Orange `TODO` / `FIXME` Highlighting:** Highlights `TODO` and `FIXME` comments across 100+ languages in the editor (`#e68a2e` Dark / `#d46211` Light) as well as inside Markdown Preview via the CSS Custom Highlight API.
- **LaTeX `booktabs` + One Dark / One Light Markdown Preview:** Built-in clean Markdown Preview theme featuring `booktabs`-style tables, One Dark / One Light code syntax colors, clean inline code badges, and print-ready light export.
- **Version-Independent Custom UI Asset Sync:** Automatically syncs Custom UI CSS/JS assets to VS Code's `globalStorageUri` and merges `custom-ui-style.external.imports` without overwriting user-added imports (fully restored by `Restore Previous Settings`).
- **Prose Margin Breathing Room:** Adds clean left spacing for line numbers in Markdown, LaTeX, BibTeX, and plain-text files when `editor.glyphMargin` is hidden, plus improved Windows font fallbacks (`Cascadia Code`, `Consolas`).

## [0.3.1] - 2026-12-19

### Added
- **IntelliJ-style Compact Usages Popup:** Clicking `Show usages` (or pressing `Option+Cmd+F7` / `Ctrl+Alt+F7`) now opens a compact frosted-glass popup with file icons, relative path + line number, code preview, and instant search filtering (plus a button to open VS Code Peek References).
- **Smart Single-Usage Jump:** When a symbol has only 1 usage, jumps directly to it and displays a temporary inline `"It's the only usage in Project Files"` badge; with multiple usages, stays calmly at the declaration until you select a target.
- **Middle-Click Go to Definition:** Enables VS Code's native `editor.mouseMiddleClickAction: "ctrlLeftClick"` so middle-clicking calls jumps to definitions and middle-clicking declarations opens usages.
- **IntelliJ-style Git Smart Commit:** Configures `git.enableSmartCommit: true`, `git.smartCommitChanges: "tracked"`, and `git.untrackedChanges: "separate"` so tracked changes commit cleanly without manual staging while untracked files stay separated.
- **JetBrains Mono Editor Typography:** Configures `'JetBrains Mono'` fallback stack with ligatures (`editor.fontLigatures: true`) and `1.6` line height.
- Added Light Mode demo screenshot (`assets/demo-light.png`) to README.

### Changed
- Switched default `intellijGlassIslands.showUsages.mode` to `"codelens"` for effortless single-click access (while keeping `"inline"` with lazy hover usages popup and `"off"` available).
- Upgraded `IntelliJ Glass Islands Dark` syntax palette to richer **Vivid** tones (`#ef596f`, `#89ca78`, `#d55fde`, `#2bbac5`).
- Tuned macOS Light Mode glass presets to be airier and more translucent (`0.34` editor / `0.22` panel in Balanced mode).

### Fixed
- Added `"types": ["node"]` to `tsconfig.json` for full TypeScript 6.0 compatibility (0 diagnostics in VS Code 1.151+).

## [0.3.0] - 2026-12-19

### Added
- **IntelliJ-style `Show usages` Hints:** Displays a clean inline `Show usages` hint next to functions, methods, classes, and interfaces across all programming languages (TypeScript, Python, Java, C++, Go, Rust, etc.).
- Configurable via `intellijGlassIslands.showUsages.mode`:
  - `"inline"` (default): Inlay hint right next to the declaration (`Cmd+Click` / `Ctrl+Click` to open Peek References).
  - `"codelens"`: Single-click CodeLens directly above declarations.
  - `"off"`: Disable `Show usages` hints.
- Styled `editorInlayHint.background` transparently in both Dark & Light themes for a clean, pill-free IntelliJ look.

## [0.2.1] - 2026-12-19

### Changed
- **Explorer Problem Colors:** Changed `list.errorForeground` to distinct orange (`#e68a2e` Dark / `#d46211` Light) alongside amber warnings (`#e5c07b` / `#c27803`) so red in the Explorer is exclusively reserved for **Git Untracked** files.

## [0.2.0] - 2026-12-19

### Fixed
- **Windows 11 Glass Support (#1):** Replaced macOS-only `vibrancy` + `transparent: true` with platform-specific Windows 11 native Acrylic (`backgroundMaterial: "acrylic"` without `transparent: true`) so Windows no longer renders a completely see-through unblurred sidebar.
- Added dedicated frosted shell tint levels for Windows across **Subtle**, **Balanced**, and **Ultra Glass** presets so all three transparency modes visibly adjust both the sidebar and editor surfaces.
- `Tune Glass Transparency` now also refreshes `custom-ui-style.electron` for the current OS so upgrading Windows users get the Acrylic fix automatically.

## [0.1.0] - 2026-12-18

### Added
- Built-in **IntelliJ Glass Islands Dark** and **IntelliJ Glass Islands Light** color themes with JetBrains VCS Git colors and Explorer hierarchy guides.
- Interactive **Apply Setup** wizard supporting **Full macOS Glass + Islands** and **Native Islands Only** modes.
- **Tune Glass Transparency** command with **Subtle**, **Balanced**, and **Ultra Glass** presets for both Dark and Light modes.
- Automatic settings backup and **Restore Previous Settings** command.
- Unit tests and GitHub Actions CI workflow.
