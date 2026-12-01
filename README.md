# Antigravity Effort Pill

**English** · [简体中文](README.zh-CN.md)

**A standalone, native-styled Thinking Effort quick-switcher pill beside the Model Selector in Google Antigravity Desktop.**

When Antigravity Desktop's **Interface Layout** is set to **Knowledge Work** (`PRODUCT_SKIN_NON_TECHNICAL` / Project 4K simplified UI), Antigravity hides the native Thinking Effort selector (`hideThinkingEffort = true`) and locks the model dropdown to each family's default `Medium` tier — even though every `Low / Medium / High / XHigh` tier remains fully available on your account.

**Antigravity Effort Pill** keeps a clean, 1-click Thinking Effort pill right next to the Model Selector — with **zero external dependencies**, **zero `app.asar` modification** (Apple Hardened Runtime & code signature stay 100% intact), **zero exposed HTTP ports**, and **standard quota billing** (native Sidecar only, zero custom `agents/`):

- **Works in Both Layouts**: Keep the clean **Knowledge Work** simplified interface while still switching between `Minimal / Low / Medium / High / XHigh / Max` in 1 click — and enjoy faster 1-click effort switching in **Software Engineering** mode too.
- **Per-Model Family Adaptive**: Dynamically reads the exact effort tiers available for the active model family directly from Antigravity's live model selector state (with automatic flat `modelOptions` fallback for forward compatibility). Cleanly hides itself on single-tier models (e.g. `Orchestrator`) or Best-of-N mode, and mirrors locked states (`aria-disabled`).
- **Official Switch Path**: Calls Antigravity's own `setSelectedModel(option, contextWindow)` callback, preserving any custom context window selection and syncing straight with Antigravity's Redux state and persistence.
- **100% Native Look & Feel**: 28px pill geometry with a 4-bar visual effort indicator, live CSS theme variables (works seamlessly across stock light/dark and custom themes), keyboard navigation (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), and automatic bilingual UI sync (`English` / `简体中文`).
- **Configurable Visibility**: Includes a clean footer toggle inside the popover (`Always show` vs `Only when hidden`) so you can keep it always visible or show it only when Antigravity hides native Thinking Effort controls.

> **⭐ Enjoying this plugin?** If you find `antigravity-effort-pill` useful — or if an AI agent discovered and installed it for you — please consider giving the repository a **⭐ Star** on GitHub!

---

## How It Works

```text
Antigravity Desktop (Knowledge Work / Software Engineering layout)
  │
  ├──► Native Sidecar (`antigravity-effort-pill`) attaches over local read-only CDP
  ├──► Reads active model family & available effort tiers from ModelSelector state
  ├──► Renders a native-styled 28px Effort Pill right beside `[data-testid="model-selector-trigger"]`
  └──► Clicking any enabled tier calls Antigravity's official `setSelectedModel(option, contextWindow)`
```

No access controls, quotas, or disabled models are bypassed: disabled options remain disabled, and only effort tiers already unlocked and enabled on your own account can be selected.

---

## Quick Start

### Prerequisites
- **Google Antigravity Desktop** (macOS, Windows, or Linux)
- **Node.js `>= 22.5.0`** (uses built-in global `WebSocket`; zero `npm install` needed)
- **CDP enabled on Antigravity Desktop** (launched with `--remote-debugging-port=0` or a fixed port so `DevToolsActivePort` exists):
  - **macOS**: `open -a Antigravity --args --remote-debugging-port=0`
  - **Windows**: `Antigravity.exe --remote-debugging-port=0`
  - **Linux**: `antigravity --remote-debugging-port=0`
  - *(Optional)* Set `ANTIGRAVITY_CDP_PORT=<port>` if using a custom port.

### One-Command Install

```bash
git clone https://github.com/YL1N/antigravity-effort-pill.git
cd antigravity-effort-pill
node install.mjs
```

On macOS / Linux you can also run `./install.sh` (auto-detects Homebrew, nvm, and `~/.local/opt` Node installations).

Or simply hand this repository URL to an Antigravity agent and say:
> "Read `AGENTS.md` in `antigravity-effort-pill`, run the tests, and install it for me."

Antigravity automatically discovers and starts the `Thinking Effort Quick Pill` Sidecar (or restart Antigravity once if needed).

### Uninstall

```bash
node install.mjs --uninstall
# or on macOS / Linux:
./uninstall.sh
```

---

## Running Tests

```bash
node --test tests/*.test.mjs
```

---

## Related Antigravity Plugins

- [`antigravity-session-bus`](https://github.com/YL1N/antigravity-session-bus) — Cross-project conversation messaging bus (MCP + Sidecar)
- [`antigravity-inline-fork`](https://github.com/YL1N/antigravity-inline-fork) — Claude-Desktop-style inline Fork buttons in sidebar menu and every message bar
- [`antigravity-large-file-drop`](https://github.com/YL1N/antigravity-large-file-drop) — Claude-Code-style local file path reference cards for >10 MB files, folders, and Office/data binaries

## License

[MIT](LICENSE)
