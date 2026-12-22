# QPlug Designer – MCP bridge

Local MCP (Model Context Protocol) server that lets an AI agent (Hermes, Codex,
Claude Code, …) build Q-SYS plugins inside the running QPlug Designer app.

```
agent ──stdio(MCP)──▶ MODULES/mcp/qplug-mcp.js ──HTTP 127.0.0.1──▶ QPlug Designer (Electron main)
                                                              └─ executeJavaScript ─▶ project store
```

* The Electron app opens a localhost-only HTTP endpoint on a random port and
  writes `{ port, token }` to `%APPDATA%\qplug-designer\mcp.json`.
* `qplug-mcp.js` is a thin stdio MCP server that reads that file and forwards
  every tool call to the app. **The app must be running** (the StartScreen or a
  project window is enough).
* Every change goes through the app's project store, so undo (Ctrl+Z), the
  dirty flag and all panes update live.

## Tools

| Tool | What it does |
|---|---|
| `qplug_guide` | Authoring guide (workflow, control types, layout keys, property types, pins, components, pitfalls, example) – static, works without the app. Also exposed as MCP resource `qplug://guide` |
| `qplug_get_state` | Full project state (info, properties, controls+layout, graphics, pins, pages, components/wiring, process graph, scripts, rectifyCode) |
| `qplug_apply` | Batch of operations: `set_info`, `set_plugin`, `add/update/remove_property`, `add/update/remove_control`, `add/update/remove_graphic`, `add/update/remove_pin`, `add/rename/remove/set_active_page`, `add/set/remove_script`, `add_component`, `remove_component`, `connect`, `set_process` |
| `qplug_catalog` | List the 83 embeddable Q-SYS components, or details (properties + control pins) of one `type` |
| `qplug_export` | Write `.qplug` (or encrypted `.qplugx2` with `encrypted:true`) |
| `qplug_validate` | Lua syntax check (luaparse) + structural checks |
| `qplug_screenshot` | PNG of the Graphic Editor pane (or the whole window with `full:true`) |
| `qplug_open` / `qplug_save` | Open / save a `.qproj` project file |

## Connecting

### Hermes Agent
Add to `config.yaml` (or install via the connections tool):

```yaml
mcp_servers:
  qplug-designer:
    command: node
    args:
      - "C:\\path\\to\\qplug-designer\\MODULES\\mcp\\qplug-mcp.js"
```

### OpenAI Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.qplug-designer]
command = "node"
args = ["C:\\path\\to\\qplug-designer\\MODULES\\mcp\\qplug-mcp.js"]
```

### Claude Code

```
claude mcp add qplug-designer -- node "C:\path\to\qplug-designer\MODULES\mcp\qplug-mcp.js"
```

## Manual test (without an agent)

```powershell
# 1. start the app
cd "C:\path\to\qplug-designer"
npx electron .

# 2. in another terminal: send an MCP initialize + tools/list
'{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1"}}}' | node MODULES\mcp\qplug-mcp.js
```

## Notes

* The endpoint is bound to `127.0.0.1` only and requires the random token from
  `mcp.json`; it is removed when the app quits.
* `qplug_apply` returns `{ ok, results:[{index, op, ok, result|error}] }` – a
  failing operation does not abort the rest of the batch.
* Embedded components: `add_component` creates a node in the process graph;
  `connect` wires two nodes by name (`from`/`to` = component name or plugin pin
  name, `fromPin`/`toPin` = socket names, e.g. `"Output 1"` → `"Input 1"`).
  Only audio connections end up in `GetWiring` (Q-SYS limitation).
