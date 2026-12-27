# IntelliJ Glass Islands for VS Code

An IntelliJ-inspired **rounded Islands UI**, **macOS Liquid Glass vibrancy**, **clean Explorer hierarchy**, and **JetBrains VCS Git color logic** — packaged as a lightweight, open-source VS Code extension with automatic **Dark & Light Mode** support.

![IntelliJ Glass Islands — macOS Dark Mode Demo](assets/demo-dark.png)

![IntelliJ Glass Islands — macOS Light Mode Demo](assets/demo-light.png)

> Designed to bridge the polish of JetBrains New UI & macOS vibrancy with the speed and ecosystem of Visual Studio Code.

---

## Features

- **Dark & Light Themes Included:**
  - `IntelliJ Glass Islands Dark` — Vivid One-Dark-inspired syntax palette with low-glare rounded island surfaces.
  - `IntelliJ Glass Islands Light` — Clean high-legibility light theme designed for macOS light vibrancy.
  - Automatically follows your OS Dark/Light appearance (`window.autoDetectColorScheme`).
- **IntelliJ VCS Git File Colors & Smart Commit:**
  - **Untracked (`U`)** → Red *(exclusively reserved for Git untracked files)*
  - **Added / Staged (`A`)** → Green
  - **Modified / Renamed (`M`, `R`)** → Blue
  - **Deleted (`D`)** → Muted Grey
  - **Conflicting (`C`)** → Bright Red
  - **Errors / Warnings in Explorer & Tabs** → Orange / Amber *(Git status colors take visual priority over warning yellow, while errors remain highest priority)*
  - **IntelliJ Git Workflow:** Automatically enables `git.enableSmartCommit` (tracked files only), separates untracked files (`git.untrackedChanges: "separate"`), styles the editor Git gutter as a rounded `4px` IntelliJ bar (`6px` on contiguous block hover), turns the inline diff peek into a compact rounded card with 2-line context, and adds a **Revert Change** button for already-staged hunks.
- **Secondary Sidebar (Chat / Agent Sessions) Glass:**
  - Extends seamless frosted glass and elevated rounded input/code-block cards to the right Chat & Sessions sidebar in both Dark and Light modes.
  - Messages stay transparent on hover and focus, and chat text fades out softly underneath the prompt pinned to the top.
- **Readable Where It Matters:**
  - The bottom panel (Problems, Output, Debug Console, Terminal, Ports) is fully opaque, and small popups, menus, tooltips, and notifications are nearly opaque.
- **Cleaner Explorer & Editor Ergonomics:**
  - `18px` tree indentation (up from VS Code's cramped `8px` default) + always-visible indent guides + Sticky Scroll
  - Top Activity Bar so the Explorer island gets four clean rounded corners
  - **Middle-Click Navigation:** Native `editor.mouseMiddleClickAction: "ctrlLeftClick"` (middle-click a call to jump to definition, just like IntelliJ)
  - **JetBrains Mono Typography:** Configured with ligatures and `1.6` line height (gracefully falls back to `Cascadia Code` / `Consolas` / `Menlo` if not installed)
  - **Orange `TODO` / `FIXME` Highlighting:** Automatic TextMate grammar injections highlight `TODO` and `FIXME` comments in orange across 100+ programming, config, and markup languages (and in Markdown Preview).
- **LaTeX `booktabs` + One Dark / One Light Markdown Preview:**
  - Built-in Markdown Preview styling with academic `booktabs`-style tables, soft inline code pills, One Dark / One Light syntax highlighting, and clean PDF/print output — works even in Restricted Mode.
- **IntelliJ-style `Show usages` Popup & Navigation:**
  - Single-click **`Show usages`** CodeLens above functions, methods, classes, and interfaces across all languages with a language server (or press `Option+Cmd+F7` / `Ctrl+Alt+F7`).
  - **Smart behavior:** Jumps directly to a single usage with a temporary `"It's the only usage in Project Files"` inline badge; opens a compact frosted-glass searchable popup when multiple usages exist.
  - Configurable via `intellijGlassIslands.showUsages.mode` (`"codelens"` default, `"inline"` with hover popup, or `"off"`).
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
| `IntelliJ Glass Islands: Show Usages (IntelliJ Popup)` | Opens the compact IntelliJ-style usages popup (`Option+Cmd+F7` / `Ctrl+Alt+F7`) or jumps directly if only 1 usage exists. |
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

- **[Custom UI Style](https://marketplace.visualstudio.com/items?itemName=subframe7536.custom-ui-style)** (`subframe7536.custom-ui-style`) — enables native macOS `vibrancy`, Windows 11 `acrylic` backdrop, `12px` island corners, and the IntelliJ Git gutter / diff popup enhancements.
- **[JetBrains New UI File Icon Theme](https://marketplace.visualstudio.com/items?itemName=fogio.jetbrains-file-icon-theme)** (`fogio.jetbrains-file-icon-theme`) — crisp JetBrains folder & file icons.

---

## Architecture & Development

```text
├── assets/
│   ├── custom-ui/                   # Modular CSS & JS synced to globalStorage for Custom UI Style
│   ├── markdown/                    # Built-in LaTeX booktabs Markdown Preview CSS & TODO highlighter
│   ├── icon.png                     # 256×256 Marketplace icon
│   ├── demo-dark.png                # macOS Dark Mode preview
│   └── demo-light.png               # macOS Light Mode preview
├── syntaxes/                        # TextMate comment injections for orange TODO/FIXME highlighting
├── src/
│   ├── customUiAssets.ts            # Syncs CSS/JS to version-independent globalStorageUri
│   ├── customUiImports.ts           # Pure merge/cleanup logic for custom-ui-style.external.imports
│   ├── extension.ts                 # VS Code command registration, wizard & backup/restore
│   ├── presets.ts                   # Pure platform-aware config & Dark/Light glass builders
│   ├── revertStaged.ts              # "Revert Change" action for staged hunks in dirty-diff peek
│   ├── revertStagedCore.ts          # Pure line-span & hunk replacement planner
│   ├── usages.ts                    # IntelliJ-style Show usages CodeLens, popup & badges
│   └── usagesCore.ts                # Pure symbol filtering & language rules
├── test/
│   ├── customUiImports.test.ts      # External imports merge & backup backfill tests
│   ├── presets.test.ts              # Platform & preset unit tests (node:test)
│   ├── revertStaged.test.ts         # Staged hunk revert planner tests
│   └── usages.test.ts               # Symbol filtering unit tests (node:test)
├── themes/
│   ├── intellij-glass-dark.json     # Vivid Dark Islands + IntelliJ VCS color theme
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
code --install-extension intellij-glass-islands-0.4.1.vsix
```

---

## License

[MIT](./LICENSE) © 2026 Alexander Muhulica
