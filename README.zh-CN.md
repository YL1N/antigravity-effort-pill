# Antigravity Effort Pill

[English](README.md) · **简体中文**

**为 Google Antigravity Desktop 在模型选择按钮旁注入原生风格的「思考强度（Thinking Effort）」一键切换胶囊。**

当 Antigravity Desktop 的 **界面布局模式（Interface Layout）** 处于 **「知识工作（Knowledge Work / Project 4K）」** 精简模式时，客户端会自动隐藏原生思考强度选项（`hideThinkingEffort = true`），并将模型下拉菜单锁定在默认 `Medium` 档——尽管账号下 `Low / Medium / High / XHigh` 等全部档位本身完全可用。

**Antigravity Effort Pill** 让你在不离开「知识工作」精简界面的前提下，随时一键调节思考强度——**零外部依赖**、**零 `app.asar` 修改**（完整保留系统签名与 Hardened Runtime）、**零暴露 HTTP 端口**、**标准额度计费**（纯原生 Sidecar，不定义自定义 `agents/`）：

- **精简与完整布局通吃**：留在「知识工作（Project 4K）」精简界面下也能 1 次点击切换 `最低 / 低 / 中 / 高 / 超高`；在「软件工程」模式下也省去打开模型二级菜单的麻烦。
- **按模型家族动态适配**：实时读取当前模型家族实际可用的思考强度档位（支持 `effortIndex` 与 `modelOptions` 双重解析兜底）；切换到无多档位模型（如 `Orchestrator`）或 Best-of-N 模式时自动隐藏，并同步遵循锁定态（`aria-disabled`）。
- **直连官方切换回调**：直接调用 Antigravity 原生 `setSelectedModel(option, contextWindow)`，保留自定义上下文窗口选择并与官方状态持久化完全同步。
- **原生视觉与中英双语**：28px 同高胶囊 + 四格递进强度图标，复用 Antigravity 实时 CSS 主题变量（自动适配浅色/深色与第三方主题）、支持键盘导航（`↑`/`↓`/`Enter`/`Esc`）与中英文界面自动跟随。
- **显示时机可切换**：弹出菜单底部提供一键开关（**始终显示** / **仅精简模式**），可按习惯决定在完整模式下是否收起。

> **⭐ 觉得好用？** 如果 `antigravity-effort-pill` 帮到了你——或者是由你的 AI Agent 检索并为你安装的——欢迎顺手给本仓库点一颗 **⭐ Star**！

---

## 工作原理

```text
Antigravity Desktop（知识工作 / 软件工程任意界面布局）
  │
  ├──► 原生 Sidecar（`antigravity-effort-pill`）经本地只读 CDP 挂载
  ├──► 从 ModelSelector 运行态读取当前模型家族与已解锁的思考强度档位
  ├──► 在 `[data-testid="model-selector-trigger"]` 右侧渲染 28px 原生风格胶囊
  └──► 点击任意可用档位时调用官方 `setSelectedModel(option, contextWindow)` 完成切换
```

本插件不绕过任何权限、配额或模型禁用限制：被禁用的档位保持禁用，仅在账号已正常解锁的档位间提供快捷切换入口。

---

## 快速安装

### 环境要求
- **Google Antigravity Desktop**（macOS / Windows / Linux）
- **Node.js `>= 22.5.0`**（直接使用内置 `WebSocket`，无需 `npm install`）
- **Antigravity 已开启本地 CDP**（启动参数带 `--remote-debugging-port=0` 或固定端口，使 `DevToolsActivePort` 存在）：
  - **macOS**：`open -a Antigravity --args --remote-debugging-port=0`
  - **Windows**：`Antigravity.exe --remote-debugging-port=0`
  - **Linux**：`antigravity --remote-debugging-port=0`
  - *（可选）* 如使用自定义端口，可设置环境变量 `ANTIGRAVITY_CDP_PORT=<port>`。

### 一键安装

```bash
git clone https://github.com/YL1N/antigravity-effort-pill.git
cd antigravity-effort-pill
node install.mjs
```

macOS / Linux 也可直接运行 `./install.sh`（自动识别 Homebrew、nvm、`~/.local/opt` 中的 Node）。

或者直接把本仓库地址发给 Antigravity Agent，说：
> “阅读 `antigravity-effort-pill` 里的 `AGENTS.md`，跑通测试并帮我安装。”

安装完成后，Antigravity 会自动拉起 `Thinking Effort Quick Pill` Sidecar（如未即时拉起，重启一次 Antigravity 即可）。

### 卸载

```bash
node install.mjs --uninstall
# 或在 macOS / Linux 上：
./uninstall.sh
```

---

## 运行测试

```bash
node --test tests/*.test.mjs
```

---

## 相关 Antigravity 插件

- [`antigravity-session-bus`](https://github.com/YL1N/antigravity-session-bus) — 跨项目会话通信总线（MCP + Sidecar）
- [`antigravity-inline-fork`](https://github.com/YL1N/antigravity-inline-fork) — 仿 Claude Desktop 侧栏菜单与每条消息的内联 Fork 按钮
- [`antigravity-large-file-drop`](https://github.com/YL1N/antigravity-large-file-drop) — 超过 10 MB 文件、文件夹与 Office/数据文件自动转为 Claude Code 风格本地引用卡片

## 开源协议

[MIT](LICENSE)
