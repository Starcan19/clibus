# CLI BUS

Electron-based terminal manager that wraps multiple CLI tools (Node, npm, pnpm, Vite, Vue CLI, NestJS, Angular, Expo, Git, and AI model CLIs) in one window using `node-pty` for pseudo-terminal support.

## Features
- Single-window terminal with copy/paste context menu and frameless window chrome.
- Auto-elevate on Windows if not running as Administrator.
- Drag-and-drop or context-menu start in a chosen folder (startup folder is sent to the renderer).
- Built-in command palette/list seeded with common CLIs; uses `node-pty` when available, falls back gracefully.
- Right-click shortcuts for common commands; multi-model placeholders (Claude, Gemini, ChatGPT) ready for wiring.

## Requirements
- Node.js 18+ (Electron 28).
- npm (comes with Node). pnpm optional.
- Windows tested; Linux/macOS should work, but auto-elevate is Windows-only.

## Setup
```powershell
npm install
npm start        # dev run
# or
npm run dev      # with --dev flag passed to electron
```

## Build (optional)
```powershell
npx electron-builder
```

## Kimi CLI integration
Kimi Code CLI can be installed alongside and launched from the same terminal session.

Install or upgrade via `uv` (managed Python 3.13):
```powershell
uv tool install --python 3.13 kimi-cli
# or keep it updated
uv tool upgrade kimi-cli --no-cache
```
Ensure the uv tools bin directory is on PATH (uv writes to `%USERPROFILE%\.local\bin`). If PATH is missing, run:
```powershell
uv tool update-shell      # adds the bin path
$env:PATH = "$HOME\.local\bin;" + $env:PATH
```
Verify:
```powershell
kimi --version
```
Key Kimi commands (see official docs):
- `kimi login` / `kimi logout`
- `kimi term` (Toad terminal UI)
- `kimi web --open --port 8080` (Web UI)
- Non-interactive: `kimi --prompt "your question" --print --output-format text`
Important options include `--model`, `--work-dir`, `--add-dir`, `--continue/-C`, `--session/-S`, `--yolo` (auto-approve), and `--thinking`. Refer to the upstream reference for full option details.

## Troubleshooting
- If the terminal prints sequences like `5;41;47M...`, mouse reporting stayed enabled. Fix with:
  ```powershell
  echo "`e[?1000l`e[?1002l`e[?1003l`e[?1006l"
  ```
  or just open a new terminal tab.
- If `kimi` is not found, confirm `%USERPROFILE%\.local\bin` is on PATH and re-run `uv tool update-shell`.

## Repository
- `main.js`, `preload.js`, `renderer.js`, `index.html` define the Electron app.
- `start.bat` runs Electron.
- `package.json` scripts: `npm start`, `npm run dev`.

## License
MIT (per `package.json`).
