#!/usr/bin/env node
// QPlug Designer MCP bridge (stdio) – forwards tool calls to the running app.
// The app listens on a random localhost port and writes { port, token } to
// %APPDATA%/qplug-designer/mcp.json (or QPLUG_MCP_INFO).
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

let _pkgVersion = '1.0.0';
try { _pkgVersion = require('../../package.json').version || _pkgVersion; } catch (e) { }
const SERVER_INFO = { name: 'qplug-designer', version: _pkgVersion };
const PROTOCOL_VERSION = '2024-11-05';

// ---------- app discovery ----------
function infoPaths() {
  const list = [];
  if (process.env.QPLUG_MCP_INFO) list.push(process.env.QPLUG_MCP_INFO);
  if (process.env.APPDATA) list.push(path.join(process.env.APPDATA, 'qplug-designer', 'mcp.json'));
  list.push(path.join(os.homedir(), 'AppData', 'Roaming', 'qplug-designer', 'mcp.json'));
  list.push(path.join(os.homedir(), '.config', 'qplug-designer', 'mcp.json'));
  return list;
}

function readInfo() {
  for (const p of infoPaths()) {
    try {
      if (fs.existsSync(p)) {
        const j = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (j && j.port && j.token) return j;
      }
    } catch (e) { /* ignore */ }
  }
  return null;
}

function rpc(method, params) {
  return new Promise((resolve, reject) => {
    const info = readInfo();
    if (!info) return reject(new Error('QPlug Designer is not running (no mcp.json found). Start the app and retry.'));
    const body = JSON.stringify({ method: method, params: params || {} });
    const req = http.request({
      host: '127.0.0.1',
      port: info.port,
      path: '/rpc',
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
        'x-qplug-token': info.token
      },
      timeout: 180000
    }, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try {
          const j = JSON.parse(data || '{}');
          if (!j.ok) return reject(new Error(j.error || ('HTTP ' + res.statusCode)));
          resolve(j.result);
        } catch (e) {
          reject(new Error('bad response from QPlug Designer: ' + String(data).slice(0, 200)));
        }
      });
    });
    req.on('error', (e) => {
      if (e.code === 'ECONNREFUSED') return reject(new Error('QPlug Designer is not running or the MCP endpoint is closed (connection refused). Start the app and retry.'));
      reject(e);
    });
    req.on('timeout', () => { req.destroy(new Error('timeout waiting for QPlug Designer')); });
    req.write(body);
    req.end();
  });
}

// ---------- authoring guide (static – works even when the app is closed) ----------
const GUIDE = `# QPlug Designer MCP – authoring guide

## Workflow
1. qplug_get_state – read the current project (info, properties, controls+layout, graphics, pins, pages, components, scripts).
2. qplug_catalog – look up embeddable Q-SYS components: {search} lists them, {type} returns properties + control pins.
3. qplug_apply – send a batch of operations (build everything in 1–3 calls).
4. qplug_validate – Lua syntax + structural checks; fix all issues with level "error".
5. qplug_export – write the .qplug (or encrypted .qplugx2).
6. qplug_screenshot – PNG of the UI Editor to visually verify the layout.

## Project model
- info (PluginInfo): Name, Version, BuildVersion, Id (GUID – auto), Author, Manufacturer, Model, Type, Description, ShowDebug, IsManaged, ExcludeLicense, Width, Height (panel size in px, default 400x300).
- properties (GetProperties): Type is one of string | integer | double | boolean | enum.
  integer/double use Min/Max; enum needs Choices (array of strings); boolean is a Yes/No combo.
- controls (GetControls + layout):
  ControlType: Button | Text | Indicator | Knob | Fader | Label  (Fader exports as Knob + Style Fader; Label as Text + IsReadOnly).
    In the Properties pane there is no separate control-type field: the ControlType follows the layout Style (Display style) —
    Button → Button, Knob/Fader → Knob, Meter/Led/Indicator → Indicator, Text/ComboBox/ListBox → Text. Via MCP it can still be set explicitly.
  control fields: ButtonType (Toggle|Momentary|Trigger|StateTrigger|On|Off|Custom), ControlUnit (dB|Hz|Float|Integer|Pan|Percent|Position|Seconds),
    IndicatorType (Led|Meter|Text|Status), Min, Max, DefaultValue, PinStyle (Input|Output|Both|None), UserPin, Icon, IconType (Icon|Image|SVG),
    Count (1..N), CountSource (fixed|property), CountProperty.
  layout fields: PrettyName ("Group~Name"), Style (Button|Text|Knob|Fader|Meter|Led|Indicator|ListBox|ComboBox|Media|None),
    Position [x,y], Size [w,h], Color, TextColor, FontSize, Font, FontStyle, IsBold, HTextAlign (Left|Center|Right), VTextAlign (Top|Center|Bottom),
    CornerRadius, Margin, Padding, StrokeWidth, StrokeColor, Fill, OffColor, IconColor, BackgroundColor, Legend, ButtonStyle, ButtonVisualStyle,
    CustomButtonUp, CustomButtonDown, TextBoxStyle (Normal|Meter|NoBackground), ShowTextbox, IsReadOnly, MeterStyle, IndicatorType,
    WordWrap, ClassName, UnlinkOffColor, Spacing, Direction (v|h stacked arrays, none = No Stacking: per-element layouts in PageElements[page]["i"]).
  Colors are hex strings like "#rrggbb".
- graphics: type Label | Text | Header | GroupBox | Rectangle | Image | Svg.
  fields: Text, Position, Size, Color, TextColor, FontSize (Text graphic: TextSize), Font (Text: TextFontStyle), FontStyle, IsBold,
    HTextAlign, VTextAlign, CornerRadius, Margin, Padding, StrokeWidth, StrokeColor, Fill, Page. Image/Svg need base64 + imageType.
- pages: add_page {name}, rename_page, remove_page, set_active_page. Every control layout and graphic has a Page (default = active page).
- pins (GetPins): Name, Direction input|output, Domain "" (audio) or "serial".
- components (embedded Q-SYS components, GetComponents): add_component {type, name, props, pins?:[...]}; connect {from, fromPin, to, toPin}.
  from/to = component name, plugin pin name, "Controls-IN", "Controls-OUT"; fromPin/toPin = socket names (audio: "Input", "Input 1..n", "Output", "Output 1..n";
  control pins: the concrete pin labels of qplug_catalog {type} -> controlPins).
  Audio links go to GetWiring. Control links (plugin controls <-> component control pins, or control pin -> control pin) are exported as
  runtime Lua (Controls.X.EventHandler -> Comp["input.1.gain"].Value / .Boolean / .String) — only concrete pins of supported components
  (mixer, gain, crossfader, ramp) exist; a component control pin must be enabled in the node's pins list (add_component pins:[...]) to be wireable.
- scripts: Lua tabs (name + code). The exporter wraps the runtime in "if Controls then ... end" automatically; Controls.<Name> is the control table.
- rectifyCode: body of RectifyProperties(props) – runs in Q-SYS Designer whenever a property changes; "return props" is appended automatically.
- snapshots: named plugin states. A snapshot stores the complete design state (controls, layout, graphics, pages, pins, schematic); activeSnapshot = id of the snapshot being edited (null = Default). Ops: add_snapshot {name}, save_snapshot {snapshot} (stores the current editor state), clear_snapshot, remove_snapshot, activate_snapshot {snapshot|null}, rename_snapshot {snapshot, name}, set_design_time {code}.
- designTimeCode: design-time Lua from the Script Editor tab "Design Time" (exported verbatim at the top of the plugin, right after PluginInfo — top-level helpers/constants plus complete functions). SnapshotSelect(props) returns a snapshot name ("Default" = fallback); defining GetControls/GetPages/GetControlLayout/GetPins/GetComponents/GetWiring/GetPrettyName/GetColor replaces the generated reserved function (not branched — your code decides). Functions with an empty body (only comments) are ignored. preludeCode / propertyCtrlCode from older projects are merged into designTimeCode on load.

## Conventions & pitfalls
- Control names: letters, digits, underscore – they become Controls.<Name> in Lua.
- Keep elements inside a 300 x 200 area or let the layout grow; Q-SYS sizes the plugin panel from the layout (there is no panel width/height in PluginInfo — info.Width/info.Height is only the editor's minimum canvas).
- Arrays: Count > 1 renders N copies stacked (Direction v/h, Spacing). Direction "none" = No Stacking:
  each element has its own layout in layout[name].PageElements[page]["1".."N"] (exported as explicit
  layout["NAME i"] entries with their own Position/Size/Style, no loop); CountSource is fixed then.
  Q-SYS control pins for array controls are one per element: "NAME 1" … "NAME N".
- Enum property: Choices must be an array of strings; Value must be one of them.
- Icons: Icon = Q-SYS icon name (IconType Icon) or base64 image (IconType Image/SVG).
- Always run qplug_validate before qplug_export.

## Example (one qplug_apply batch)
{"ops":[
 {"op":"set_info","info":{"Name":"My Plugin","Version":"1.0","Width":400,"Height":300}},
 {"op":"add_property","type":"integer","name":"Inputs","value":4,"min":1,"max":16},
 {"op":"add_control","type":"Knob","name":"Level","layout":{"PrettyName":"Audio~Level","Style":"Knob","Position":[20,40],"Size":[70,70],"Color":"#3a7bd5"},"control":{"ControlType":"Knob","ControlUnit":"dB","Min":-100,"Max":20,"DefaultValue":0,"PinStyle":"Both"}},
 {"op":"add_graphic","type":"Label","text":"Level","position":[20,20],"size":[60,18],"fields":{"FontSize":12,"HTextAlign":"Left"}},
 {"op":"add_pin","name":"In 1","direction":"input"},
 {"op":"add_component","type":"gain","name":"Gain1","props":{"max_gain":20,"min_gain":-100}},
 {"op":"connect","from":"In 1","fromPin":"In 1","to":"Gain1","toPin":"Input"},
 {"op":"set_script","name":"main.lua","code":"if Controls then\\n  -- runtime\\nend"}
]}
`;

// ---------- tool definitions ----------
const APPLY_DOC = [
  'Apply a batch of operations to the open project (each goes through the app store: undo snapshot + live UI).',
  'Operations (array items):',
  "- {op:'set_info', info:{Name,Version,BuildVersion,Id,Author,Manufacturer,Model,Type,Description,ShowDebug,IsManaged,ExcludeLicense,Width,Height}}",
  "- {op:'set_plugin', fields:{prettyName,color,rectifyCode,designTimeCode}} (preludeCode / propertyCtrlCode accepted as aliases)",
  "- {op:'add_property', type:'string'|'integer'|'double'|'boolean'|'enum', name, value?, min?, max?, choices?:[..], header?, comment?, description?}",
  "- {op:'update_property', name, fields:{name?,type?,value?,min?,max?,choices?,header?,comment?,description?}}",
  "- {op:'remove_property', name}",
  "- {op:'add_control', type:'Button'|'Text'|'Indicator'|'Knob'|'Fader'|'Label', name?, count?, page?, layout:{PrettyName,Style,Position:[x,y],Size:[w,h],Color:'#rrggbb',TextColor,FontSize,Font,FontStyle,IsBold,HTextAlign,VTextAlign,CornerRadius,Margin,Padding,StrokeWidth,StrokeColor,Fill,OffColor,IconColor,BackgroundColor,Legend,ButtonStyle,ButtonVisualStyle,TextBoxStyle,ShowTextbox,FaderStyle,IsReadOnly,MeterStyle,MeterSegments,LedStyle,IndicatorType,WordWrap,ClassName,UnlinkOffColor,Spacing,Direction}, control:{ControlType,ButtonType,ControlUnit,IndicatorType,Min,Max,DefaultValue,PinStyle:'Input'|'Output'|'Both'|'None',UserPin,Icon,IconType,Count,CountSource:'fixed'|'property',CountProperty}}",
  "- {op:'update_control', name, newName?, layout:{...}, control:{...}}",
  "- {op:'remove_control', name}",
  "- {op:'add_graphic', type:'Label'|'Text'|'Header'|'GroupBox'|'Rectangle'|'Image'|'Svg', text?, position?:[x,y], size?:[w,h], fields?:{...}, base64?, imageType?}",
  "- {op:'update_graphic', index, fields:{...}}",
  "- {op:'remove_graphic', index}",
  "- {op:'add_pin', name, direction:'input'|'output', domain:''|'serial'}",
  "- {op:'update_pin', index, fields:{Name,Direction,Domain}}",
  "- {op:'remove_pin', index}",
  "- {op:'add_page', name?} | {op:'rename_page', name, newName} | {op:'remove_page', name} | {op:'set_active_page', name}",
  "- {op:'add_script', name, code} | {op:'set_script', name, code} | {op:'remove_script', name}",
  "- {op:'add_component', type, name?, props?:{...}, pins?:['Input 1 Gain',...], x?, y?} | {op:'remove_component', name} | {op:'connect', from, fromPin, to, toPin} (from/to: component name, pin name, 'Controls-IN', 'Controls-OUT') | {op:'set_process', nodes:[...], links:[...]}",
  "- snapshots: {op:'add_snapshot', name} | {op:'rename_snapshot', snapshot, name} | {op:'save_snapshot', snapshot} | {op:'clear_snapshot', snapshot} | {op:'remove_snapshot', snapshot} | {op:'activate_snapshot', snapshot} (null = Default) | {op:'set_design_time', code} (aliases: set_property_ctrl, set_preload)  (snapshot = name or id; save_snapshot stores the current editor state)",
  'Returns {ok, results:[{index, op, ok, result|error}]}.'
].join('\n');

const TOOLS = [
  {
    name: 'qplug_guide',
    description: 'Return the QPlug Designer authoring guide: workflow, project model, control types, layout keys, property types, pins, embedded components, scripts, pitfalls and an example batch. Call this FIRST before building a plugin.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'qplug_get_state',
    description: 'Get the current QPlug Designer project: plugin info, properties, controls (with layout), graphics, pins, pages, embedded components/wiring, process graph, scripts and rectifyCode. Call this before editing.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'qplug_apply',
    description: APPLY_DOC,
    inputSchema: {
      type: 'object',
      properties: {
        ops: { type: 'array', items: { type: 'object' }, description: 'List of operations (see description)' }
      },
      required: ['ops']
    }
  },
  {
    name: 'qplug_catalog',
    description: 'List the 83 embeddable Q-SYS components (GetComponents) or, with {type}, the properties and control pins of one component. Use it before add_component to know valid property keys and pin names.',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Filter the component list by name/type' },
        type: { type: 'string', description: 'Component type (e.g. "mixer", "gain", "delay") – returns properties and control pins' }
      }
    }
  },
  {
    name: 'qplug_export',
    description: 'Export the current project to a .qplug file (or encrypted .qplugx2 with encrypted:true). Returns the written path and size.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Output file path (.qplug / .qplugx2)' },
        encrypted: { type: 'boolean', description: 'Write an encrypted .qplugx2 (default false)' },
        mode: { type: 'string', description: 'Encryption mode: CoreAndEmulate (V2, default) or CoreAndEmulateV3 (V3)' }
      },
      required: ['path']
    }
  },
  {
    name: 'qplug_validate',
    description: 'Validate the plugin: Lua syntax check of the exported code (luaparse) plus structural checks (controls without layout, missing Min/Max, unknown pages, empty Id …). Returns {ok, syntax, issues}.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'qplug_screenshot',
    description: 'Capture a PNG screenshot of the UI Editor pane (or the whole window with full:true) so you can visually check the layout.',
    inputSchema: {
      type: 'object',
      properties: { full: { type: 'boolean', description: 'Capture the whole app window instead of the UI Editor pane' } }
    }
  },
  {
    name: 'qplug_open',
    description: 'Open a .qproj project file in the app (replaces the current project).',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string', description: 'Path to a .qproj file' } },
      required: ['path']
    }
  },
  {
    name: 'qplug_save',
    description: 'Save the current project as .qproj (defaults to the current file path).',
    inputSchema: {
      type: 'object',
      properties: { path: { type: 'string', description: 'Target .qproj path (optional)' } }
    }
  }
];

// ---------- tool calls ----------
async function callTool(name, args) {
  args = args || {};
  switch (name) {
    case 'qplug_guide': {
      return { content: [{ type: 'text', text: GUIDE }] };
    }
    case 'qplug_get_state': {
      const st = await rpc('get_state', {});
      return { content: [{ type: 'text', text: JSON.stringify(st) }] };
    }
    case 'qplug_apply': {
      if (!Array.isArray(args.ops)) throw new Error('"ops" must be an array of operations');
      const res = await rpc('apply', { ops: args.ops });
      return { content: [{ type: 'text', text: JSON.stringify(res) }], isError: !res.ok };
    }
    case 'qplug_catalog': {
      const res = await rpc('catalog', { search: args.search, type: args.type });
      return { content: [{ type: 'text', text: JSON.stringify(res) }] };
    }
    case 'qplug_export': {
      const res = await rpc('export', { path: args.path, encrypted: !!args.encrypted, mode: args.mode });
      return { content: [{ type: 'text', text: JSON.stringify(res) }] };
    }
    case 'qplug_validate': {
      const res = await rpc('validate', {});
      return { content: [{ type: 'text', text: JSON.stringify(res) }], isError: !res.ok };
    }
    case 'qplug_screenshot': {
      const res = await rpc('screenshot', { full: !!args.full });
      return {
        content: [
          { type: 'image', data: res.base64, mimeType: res.mime || 'image/png' },
          { type: 'text', text: 'QPlug Designer screenshot ' + res.width + 'x' + res.height }
        ]
      };
    }
    case 'qplug_open': {
      const res = await rpc('open', { path: args.path });
      return { content: [{ type: 'text', text: JSON.stringify(res) }] };
    }
    case 'qplug_save': {
      const res = await rpc('save', { path: args.path });
      return { content: [{ type: 'text', text: JSON.stringify(res) }] };
    }
    default:
      throw new Error('unknown tool: ' + name);
  }
}

// ---------- MCP stdio loop ----------
function send(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

async function handleMessage(msg) {
  const id = msg.id;
  const method = msg.method;
  if (method === undefined) return; // a response from the client – ignore
  const isNotification = (id === undefined || id === null);
  const reply = (result) => { if (!isNotification) send({ jsonrpc: '2.0', id: id, result: result }); };
  const fail = (code, message) => { if (!isNotification) send({ jsonrpc: '2.0', id: id, error: { code: code, message: message } }); };

  try {
    if (method === 'initialize') {
      return reply({
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {}, resources: {} },
        serverInfo: SERVER_INFO
      });
    }
    if (method === 'notifications/initialized' || method === 'initialized') return;
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: TOOLS });
    if (method === 'tools/call') {
      const p = msg.params || {};
      try {
        const result = await callTool(p.name, p.arguments);
        return reply(result);
      } catch (e) {
        return reply({ content: [{ type: 'text', text: 'Error: ' + String((e && e.message) || e) }], isError: true });
      }
    }
    if (method === 'resources/list') {
      return reply({
        resources: [{
          uri: 'qplug://guide',
          name: 'QPlug Designer authoring guide',
          description: 'How to build Q-SYS plugins with the qplug_* tools (workflow, control types, layout keys, pitfalls)',
          mimeType: 'text/markdown'
        }]
      });
    }
    if (method === 'resources/read') {
      const uri = (msg.params && msg.params.uri) || '';
      if (uri !== 'qplug://guide') return fail(-32602, 'unknown resource: ' + uri);
      return reply({ contents: [{ uri: 'qplug://guide', mimeType: 'text/markdown', text: GUIDE }] });
    }
    if (method === 'prompts/list') return reply({ prompts: [] });
    return fail(-32601, 'Method not found: ' + method);
  } catch (e) {
    return fail(-32603, String((e && e.message) || e));
  }
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch (e) { continue; }
    handleMessage(msg).catch((e) => {
      if (msg && msg.id !== undefined) send({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: String((e && e.message) || e) } });
    });
  }
});
process.stdin.on('end', () => { process.exit(0); });
