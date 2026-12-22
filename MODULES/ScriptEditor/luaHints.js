// luaHints.js – completion suggestions for Lua + the Q-SYS plugin API
function QSYS_members() {
  return ['String', 'Value', 'Boolean', 'Position', 'Color', 'Legend',
    'EventHandler = function() end', 'PinStyle', 'DefaultValue', 'Min', 'Max'];
}

var QSYS_HINTS = [
  // Lua keywords + stdlib
  ...['and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'if', 'in',
    'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while']
    .map(k => ({ text: k, meta: 'Lua' })),
  ...['tostring', 'tonumber', 'type', 'print', 'pairs', 'ipairs', 'pcall', 'select', 'setmetatable', 'rawget', 'rawset']
    .map(k => ({ text: k, meta: 'Lua' })),
  ...['string.format', 'string.len', 'string.sub', 'string.byte', 'string.char', 'string.find',
    'string.gsub', 'string.rep', 'string.lower', 'string.upper', 'string.match', 'string.gmatch']
    .map(k => ({ text: k, meta: 'Lua string' })),
  ...['table.insert', 'table.remove', 'table.concat', 'table.sort']
    .map(k => ({ text: k, meta: 'Lua table' })),
  ...['math.floor', 'math.ceil', 'math.abs', 'math.min', 'math.max', 'math.random', 'math.huge', 'math.pi']
    .map(k => ({ text: k, meta: 'Lua math' })),
  // Q-SYS plugin reserved functions + runtime API
  { text: 'PluginInfo', meta: 'Q-SYS' },
  ...['GetProperties', 'GetControls', 'GetControlLayout', 'GetPages', 'GetPins', 'GetComponents',
    'RectifyProperties', 'GetColor', 'GetPrettyName']
    .map(k => ({ text: k, meta: 'Q-SYS reserved' })),
  // Q-SYS control / layout property names
  ...['ControlType', 'ButtonType', 'IndicatorType', 'ControlUnit', 'PinStyle', 'UserPin', 'Count',
    'DefaultValue', 'PrettyName', 'Style', 'ButtonStyle', 'TextBoxStyle', 'ShowTextbox', 'IsReadOnly',
    'HTextAlign', 'VTextAlign', 'FontStyle', 'ZOrder', 'Legend', 'CornerRadius', 'Margin']
    .map(k => ({ text: k, meta: 'Q-SYS property' })),
  { text: 'Controls', meta: 'Q-SYS' },
  { text: 'Timer.New()', meta: 'Q-SYS' },
  { text: 'Timer.CallAfter(', meta: 'Q-SYS' },
  { text: 'HttpClient', meta: 'Q-SYS' },
  { text: 'TcpSocket.New()', meta: 'Q-SYS' },
  { text: 'UdpSocket.New()', meta: 'Q-SYS' },
  { text: 'WebSocketClient', meta: 'Q-SYS' },
  { text: 'require("json")', meta: 'Q-SYS' },
  { text: 'table.insert(ctrls, {', meta: 'Q-SYS' },
  { text: 'table.insert(graphics, {', meta: 'Q-SYS' },
  { text: 'layout[""] = {', meta: 'Q-SYS' }
];

function qsysHint(editor) {
  const cur = editor.getCursor();
  const line = editor.getLine(cur.line);
  let start = cur.ch;
  while (start > 0 && /[\w."'[]/.test(line.charAt(start - 1))) start--;
  const word = line.slice(start, cur.ch);
  if (!word) return null;
  let list = [];
  let fromCh = start;

  if (word.toLowerCase().startsWith('controls.')) {
    const after = word.slice(9); // after "Controls."
    const dot = after.lastIndexOf('.');
    if (dot >= 0) {
      // "Controls.<NAME>.<member>" -> members (without a leading dot: the dot is already typed)
      const memberPart = after.slice(dot + 1).toLowerCase();
      list = QSYS_members()
        .filter(m => m.toLowerCase().startsWith(memberPart) && m.toLowerCase() !== memberPart)
        .map(t => ({ text: t, displayText: t + '   (Control member)', meta: 'Control member' }));
      fromCh = cur.ch - memberPart.length;
    } else {
      // "Controls.<partial name>" -> control names of the project
      const lower = after.toLowerCase();
      const controls = (TOP.Project && TOP.Project.controls) || [];
      list = controls
        .filter(c => c.Name.toLowerCase().startsWith(lower))
        .map(c => ({ text: c.Name, displayText: c.Name + '   (Control)', meta: 'Control' }));
      fromCh = start + 9;
    }
  } else {
    const lower = word.toLowerCase();
    list = QSYS_HINTS
      .filter(h => h.text.toLowerCase().startsWith(lower) && h.text !== word)
      .map(h => ({ text: h.text, displayText: h.text + '   ' + (h.meta || ''), meta: h.meta }));
  }
  if (!list.length) return null;
  return { list: list, from: CodeMirror.Pos(cur.line, fromCh), to: CodeMirror.Pos(cur.line, cur.ch) };
}
