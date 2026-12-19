# IntelliJ Glass Islands for VS Code

An IntelliJ-inspired **rounded Islands UI**, **macOS Liquid Glass vibrancy**, **clean Explorer hierarchy**, and **JetBrains VCS Git color logic** — packaged as a lightweight, open-source VS Code extension with automatic **Dark & Light Mode** support.

![IntelliJ Glass Islands — macOS Dark Mode Demo](assets/demo-dark.png)

> Designed to bridge the polish of JetBrains New UI & macOS vibrancy with the speed and ecosystem of Visual Studio Code.

---

## Features

- **Dark & Light Themes Included:**
  - `IntelliJ Glass Islands Dark` — One-Dark-inspired syntax palette with low-glare rounded island surfaces.
  - `IntelliJ Glass Islands Light` — Clean high-legibility light theme designed for macOS light vibrancy.
  - Automatically follows your OS Dark/Light appearance (`window.autoDetectColorScheme`).
- **IntelliJ VCS Git File Colors (No Clash with Diagnostics):**
  - **Untracked (`U`)** → Red *(exclusively reserved for Git untracked files)*
  - **Added / Staged (`A`)** → Green
  - **Modified / Renamed (`M`, `R`)** → Blue
  - **Deleted (`D`)** → Muted Grey
  - **Conflicting (`C`)** → Bright Red
  - **Errors / Warnings in Explorer** → Orange / Amber *(cleanly separated from red untracked files)*
- **Cleaner Explorer Hierarchy:**
  - `18px` tree indentation (up from VS Code's cramped `8px` default)
  - Always-visible, balanced vertical indent guides
  - Explorer Sticky Scroll enabled
  - Top Activity Bar so the Explorer island gets four clean rounded corners
- **IntelliJ-style `Show usages` Hints:**
  - Displays a clean, subtle `Show usages` hint right next to functions, methods, classes, and interfaces in any language with a language server (TypeScript, JavaScript, Python, Java, C++, Go, Rust, etc.).
  - Supports `"inline"` mode (default, next to the line — `Cmd+Click` / `Ctrl+Click` opens Peek References), `"codelens"` mode (above the line — single click), or `"off"` via `intellijGlassIslands.showUsages.mode`.
- **Two Setup Modes (Works Everywhere):**
  - **Full Glass + Islands:** Native Modern UI Islands (`5px` spacing), `12px` card corner radius, OS-native glass backdrop (**macOS `under-window` Vibrancy** and **Windows 11 `acrylic` backdrop**), and tunable translucent surfaces via [Custom UI Style](https://marketplace.visualstudio.com/items?itemName=subframe7536.custom-ui-style).
  - **Native Islands Only:** Zero binary patching — works out of the box on macOS, Windows, Linux, and locked-down corporate machines.
- **Safe Backup & Restore:** Automatically snapshots your previous global settings before applying changes so you can roll back in one command.

---

## Commands

Open the Command Palette (`Cmd + Shift + P` on macOS / `Ctrl + Shift + P` on Windows/Linux):

| Command | Description |
| --- | --- |
| `IntelliJ Glass Islands: Apply Setup (Islands + Glass)` | Interactive wizard to pick **Full macOS Glass + Islands** or **Native Islands Only** plus glass intensity. |
| `IntelliJ Glass Islands: Tune Glass Transparency` | Switch between **Subtle**, **Balanced (Default)**, and **Ultra Glass** presets for both Dark and Light modes. |
| `IntelliJ Glass Islands: Restore Previous Settings` | Restores your backed-up VS Code user settings cleanly. |

---

## Quick Start

1. Install **IntelliJ Glass Islands** (from the Marketplace or via `.vsix`).
2. Run **`IntelliJ Glass Islands: Apply Setup (Islands + Glass)`** from the Command Palette.
3. If you selected **Full macOS Glass + Islands**:
   - Accept the prompt to install **Custom UI Style** (and optionally **JetBrains New UI File Icon Theme**).
   - Run **`Custom UI Style: Reload`**.
   - Fully quit (`Cmd + Q`) and reopen VS Code once so macOS vibrancy initializes on the Electron window.

> **macOS Tip:** Make sure *System Settings → Accessibility → Display → Reduce Transparency* is turned **off**, otherwise macOS disables window vibrancy.

---

## Recommended Companion Extensions

- **[Custom UI Style](https://marketplace.visualstudio.com/items?itemName=subframe7536.custom-ui-style)** (`subframe7536.custom-ui-style`) — enables native macOS `vibrancy` and `12px` island corners.
- **[JetBrains New UI File Icon Theme](https://marketplace.visualstudio.com/items?itemName=fogio.jetbrains-file-icon-theme)** (`fogio.jetbrains-file-icon-theme`) — crisp JetBrains folder & file icons.
- **[Markdown Preview Github Styling](https://marketplace.visualstudio.com/items?itemName=bierner.markdown-preview-github-styles)** (`bierner.markdown-preview-github-styles`) — clean tables and typography in VS Code's Markdown preview.

---

## Architecture & Development

```text
├── assets/
│   └── icon.png                     # 256×256 Marketplace icon
├── src/
│   ├── extension.ts                 # VS Code command registration, wizard & backup/restore
│   └── presets.ts                   # Pure config & Dark/Light glass stylesheet builders
├── test/
│   └── presets.test.ts              # Unit tests (node:test)
├── themes/
│   ├── intellij-glass-dark.json     # Dark Islands + IntelliJ VCS color theme
│   └── intellij-glass-light.json    # Light Islands + IntelliJ VCS color theme
└── .github/workflows/ci.yml         # Automated typecheck, test, build & VSIX verification
```

### Local Build & Packaging

```bash
npm install
npm run typecheck
npm test
npm run build:prod
npm run package
```

Install the generated `.vsix` locally:

```bash
code --install-extension intellij-glass-islands-0.1.0.vsix
```

---

## License

[MIT](./LICENSE) © 2026 Alexandru Muhulica
