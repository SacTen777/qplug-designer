# QPlug Designer

**QPlug Designer** is a free, open-source visual development environment for **Q-SYS Designer plugins**
(`.qplug` files). Instead of assembling a plugin's Lua tables by hand, you lay out the plugin's control panel in a
UI editor, wire native Q-SYS audio components in a schematic, write the runtime code in a Lua script editor — and
export a ready-to-install `.qplug`, or an encrypted `.qplugx2`.

![QPlug Designer workspace](MODULES/WINDOWS/Docs/img/overview.png)

> Q-SYS, Q-SYS Designer and Q-SYS plugins are products of QSC, LLC. QPlug Designer is an independent, community
> project and is **not affiliated with or endorsed by QSC**. See [Disclaimer](#disclaimer).

---

## Features

| Area | What you get |
|---|---|
| **UI Editor** | Drag & drop layout of the plugin panel with Q-SYS control styles (Button, Text, Knob, Fader, Meter, Led, Indicator, ListBox, ComboBox, Media, None) — drawn the way Q-SYS Designer draws them. Numeric positions/sizes/colours/fonts/radius, snapping, alignment toolbar, z-order, copy/paste, undo/redo, zoom & pan. |
| **Layers & Pages** | Layer list for the active page (z-order drag), multi-page support (`GetPages`) with per-page layouts. |
| **Plugin Setup** | `PluginInfo` (Name, Version, Build Version, Id/GUID, Author, Manufacturer, Model, Reflect Type, Description, IsManaged, ExcludeLicense, ShowDebug), **snapshots** (named plugin states for property-driven plugins), plugin properties (`GetProperties`), pins (`GetPins`), export buttons. |
| **Properties pane** | Every Q-SYS control and layout setting: display style (which also picks the control type), button/indicator type, control unit, Min/Max/default, pin style & user pin, icons, colours, fonts, alignment, CSS class … with the real Q-SYS defaults pre-filled. |
| **Schematic** | Embed native Q-SYS audio components (`GetComponents` / `GetWiring`) from a catalog of 83 components, wire them together and to the plugin pins — plus the concrete component controls (all controls from Q-SYS *View Component Controls Info*) wired as runtime Lua. |
| **Script Editor** | CodeMirror with Lua syntax highlighting, **live syntax check** (Lua 5.3), autocomplete for the Q-SYS API (`Controls.…`, reserved functions, `Timer` …), ~90 Q-SYS snippets, a VS Code-style **find & replace** (Ctrl+F / Ctrl+H), a **Design Time** tab (design-time Lua: helpers, `SnapshotSelect(props)` picks the snapshot, optional `GetControls` / `GetPages` / `GetControlLayout` overrides build the UI from property values) and a **RectifyProperties()** tab. All script tabs are merged into `if Controls then … end` on export. |
| **Export** | `.qplug` (plain Lua) and encrypted **`.qplugx2`** (Core & Emulate V2/V3) using the official QSC plugin encryption tool. |
| **Documentation** | Built-in, searchable help with screenshots: every pane, the menu reference, keyboard shortcuts, a Q-SYS Lua chapter with code examples, MCP guide and troubleshooting — press **F1**. |
| **MCP / automation** | A localhost endpoint plus a stdio MCP bridge (`MODULES/mcp/qplug-mcp.js`) so AI agents (Hermes Agent, Claude Code, Claude Desktop, Codex CLI …) can build plugins in the running app. |
| **Workspace** | Dockable panes (GoldenLayout), custom workspaces, remembered window size/layout, Start Screen with recent projects. |

---

## Requirements

- **Windows 10/11** — the app is developed and tested on Windows (Electron itself is cross-platform, but paths and
  the bundled encryption tool are Windows x64).
- **Node.js 18+** (tested with Node 22) and npm.
- **Q-SYS Designer 9.x / 10.x** — only to load and test the exported plugins (the plugin folder is
  `Documents\QSC\Q-SYS Designer\Plugins`).

---

## Getting started

```powershell
git clone https://github.com/<your-account>/qplug-designer.git
cd qplug-designer
npm install
npm start
```

`Programm.bat` does the same on Windows (starts `npx electron .`).

> If the Electron binary download is blocked, run `node node_modules/electron/install.js` once and start again.

### First plugin in a minute

1. **Plugin Setup** (left): enter a name, maybe a block colour.
2. **UI Editor**: add a Knob and an Indicator from the *Elements* sidebar, move them into the panel.
3. **Properties** (right): adjust the control fields (name, unit, Min/Max …) and the style keys.
4. **Script Editor**: write the runtime logic — e.g.
   ```lua
   if Controls then
     Controls.Level.EventHandler = function(ctl)
       Controls.Status.Boolean = ctl.Value > -60
     end
   end
   ```
   (QPlug Designer wraps the tabs into `if Controls then … end` automatically if you don't write it yourself.)
5. **Start ▸ Export plugin** (`Ctrl+E`) → save `MyPlugin.qplug` into
   `Documents\QSC\Q-SYS Designer\Plugins`, restart Q-SYS Designer and find the plugin in *Schematic Elements ▸ Plugins*.

Everything is explained in detail in the built-in documentation (**F1**) — including a full chapter on the
Q-SYS-specific Lua features (`props`, `Controls`, timers, components, sandbox/scoping …).

### Encrypted export (.qplugx2)

The encrypted export runs the official **QSC Plugin Encryption Tool**
(`MODULES/TOOLS/PluginEncryptionTool/plugin_tool.dll`, MIT © QSC, LLC — its `license.txt` sits next to it) on the
**.NET 10 runtime**. Both are bundled, so the encrypted export works right after `npm install`, without anything else
to install:

- `MODULES/TOOLS/PluginEncryptionTool/` — `plugin_tool.dll` / `plugin_tool.exe` + `license.txt`
- `MODULES/TOOLS/dotnet/` — portable **.NET 10.0 runtime, Windows x64** (≈ 80 MB, `dotnet.exe` + `host/` + `shared/`),
  including Microsoft's `LICENSE.txt` and `ThirdPartyNotices.txt`

If the folder is missing, the encrypted export reports *“Encryption tool not found”* — the plain `.qplug` export works
regardless.

---

## Using the exported plugin in Q-SYS

1. Copy the `.qplug` / `.qplugx2` file to `Documents\QSC\Q-SYS Designer\Plugins`.
2. Restart Q-SYS Designer (the folder is read at startup).
3. The plugin appears in **Schematic Elements ▸ Plugins**. Every plugin needs a unique `Id` — the designer
   generates one for you; plugins with the same `Id` collide.

The built-in documentation has a *Export & Q-SYS* chapter with a checklist of common pitfalls.

---

## Building a Windows release

```powershell
npm run dist     # NSIS installer + portable zip  →  dist/
npm run pack     # unpacked app only (dist/win-unpacked) – quick test build
```

Output in `dist/`:

| File | What it is |
|---|---|
| `QPlug-Designer-Setup-<version>.exe` | NSIS installer (choosable install folder, desktop + start menu shortcuts, uninstaller) |
| `QPlug-Designer-<version>-win-x64.zip` | portable build – unzip and run `QPlug Designer.exe` |
| `win-unpacked/` | the unpacked application (same content as the zip) |

Configuration: [`electron-builder.yml`](electron-builder.yml). Notable settings:

- `MODULES/TOOLS/**` (dotnet.exe, plugin_tool) is **unpacked** (`asarUnpack`) – executables cannot be started from
  inside `app.asar`; `index.js` resolves the real path (`unpackedPath()`).
- `LICENSE` and `THIRD-PARTY-NOTICES.md` are copied next to the installed `.exe` (`extraFiles`).
- `Beispiele/` (examples) is not part of the package.
- The settings folder stays `%APPDATA%\qplug-designer` in the packaged app as well (`app.setPath('userData', …)`).

The installers are **not code-signed**, so Windows SmartScreen shows “unknown publisher” (More info ▸ Run anyway).
macOS/Linux builds are not configured – the app targets Windows.

### Automatic release on GitHub

[`.github/workflows/release.yml`](.github/workflows/release.yml) builds and publishes the installers:

```powershell
git tag v1.0.0
git push --tags
```

GitHub Actions then runs on `windows-latest`, installs the dependencies, calls `npx electron-builder --win --publish never`
and attaches the Setup `.exe` and the portable `.zip` to a new GitHub Release (release notes are generated
automatically; the website's download button picks the `.exe` from the latest release). A manual run
(Actions ▸ build-release ▸ Run workflow) builds the artifacts without creating a release.

---

## MCP interface (AI automation)

While QPlug Designer is running it opens a localhost-only HTTP endpoint (random port + token, written to
`%APPDATA%\qplug-designer\mcp.json`). The stdio bridge `MODULES/mcp/qplug-mcp.js` exposes it as MCP tools
(`qplug_get_state`, `qplug_apply`, `qplug_catalog`, `qplug_validate`, `qplug_export`, `qplug_screenshot`,
`qplug_open`, `qplug_save`, `qplug_guide`).

```yaml
# Hermes Agent · config.yaml
mcp_servers:
  qplug-designer:
    command: node
    args:
      - "C:\\path\\to\\qplug-designer\\MODULES\\mcp\\qplug-mcp.js"
```

Claude Code, Claude Desktop and Codex CLI snippets, the direct HTTP API and troubleshooting are described in
[`MODULES/mcp/README.md`](MODULES/mcp/README.md) and in the in-app documentation (F1 → *Automation (MCP)*).

---

## Examples

`Beispiele/` contains ready-made projects:

| Folder | Content |
|---|---|
| `Doku Demo/` | *Room Controller* — the small demo plugin used in the documentation screenshots. |
| `Feature Tour/` | *Atrium Controller* — a bigger project showing pages, properties, components and wiring (with an exported `.qplug` and `.qplugx2`). |
| `Adaptive Logic Controller/` | A real-world controller rebuilt with QPlug Designer. |

---

## Project structure

```
index.js                 Electron main process (window, IPC, export, encryption, MCP endpoint)
index.html / index.css   Shell: menu iframe + main window iframe
MODULES/
  MainWindow/            GoldenLayout workspace, default layout (config.js)
  Menu/                  Ribbon (File / Pages / UI Editor / Script Editor / Schematic)
  GraficEditor/          UI Editor (canvas, elements sidebar, alignment, select/move/resize)
  Layer/  Pages/         Layers & Pages panes
  Properties/            Plugin Setup pane (PluginInfo, properties, pins, export)
  ControlProperties/     Properties pane for a control / process node
  ProcessEditor/         Schematic (litegraph.js based) + Q-SYS component catalog
  ScriptEditor/          CodeMirror editor, lint, hints, snippets, find widget
  FileManagement/        project store, undo/redo, export (.qplug / .qplugx2), MCP API
  WINDOWS/               Docs (F1), StartScreen, ColorPicker, Licenses, Loading
  TOOLS/                 QSC Plugin Encryption Tool + bundled .NET 10 runtime (Windows x64)
  mcp/                   MCP stdio bridge + README
  _NodeJs/               shared CSS/JS helpers (FrameBridge, IPC helpers, scrollbars …)
Beispiele/               example projects (see above)
.github/workflows/       release.yml – builds the Windows installers on tags
electron-builder.yml     packaging config (NSIS installer + portable zip)
node_modules/            dependencies (not in git – run `npm install`)
```

The code base deliberately follows the structure of the author's earlier Electron tools: a shell page with one
`iframe` per GoldenLayout pane, each pane a small HTML/JS module talking to the project store through the shell
(`TOP.Project`, `TOP.broadcast(...)`).

**Developer mode:** set `"devMode": 1` in `config.json` to open the DevTools of the main window at startup.

**Version:** `package.json` is the single source of truth — the bottom bar of the window shows `v<version>` from it,
and the release artifacts / git tag use the same number. To release: bump `version` in `package.json`, commit, then
`git tag v<version>` and push the tag.

Application settings (window bounds, workspaces, recent projects, MCP info) live in
`%APPDATA%\qplug-designer\`.

---

## Third-party software

QPlug Designer bundles or depends on open-source software — Electron, CodeMirror, GoldenLayout, litegraph.js,
jQuery, Moveable/InfiniteViewer, Sortable, Pickr, luaparse, the QSC Plugin Encryption Tool (MIT © QSC, LLC) and
the .NET runtime. Licenses, versions and copyright notices are listed in
[`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and in the app under **Help ▸ Licenses**.

---

## Contributing

Issues and pull requests are welcome. Please keep the existing structure (one folder per pane in `MODULES/`,
the shell/conventions in `_NodeJs/`), run `node --check` on changed JS files and test your change in Q-SYS
Designer with an exported plugin.

---

## License

[MIT](LICENSE) © 2026 Isaak Matten

## Disclaimer

Q-SYS, Q-SYS Designer and Q-SYS Core are trademarks or registered trademarks of QSC, LLC. This project is an
independent tool, created by the Q-SYS developer community, and is not affiliated with, sponsored or endorsed by
QSC, LLC. Use it at your own risk — always test exported plugins in a lab design before deploying them.
