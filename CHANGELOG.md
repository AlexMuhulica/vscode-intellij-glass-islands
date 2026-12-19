# Changelog

All notable changes to **IntelliJ Glass Islands** will be documented in this file.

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
