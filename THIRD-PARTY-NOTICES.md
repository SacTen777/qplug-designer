# Third-party notices

QPlug Designer is built with and bundles open-source software. All components listed here are licensed under the
**MIT License**; the copyright lines below belong to the respective authors.

| Component | Version | License | Copyright / author | Source |
|---|---|---|---|---|
| Electron | 31.7.x | MIT | © Electron contributors · © 2013–2020 GitHub Inc. | <https://github.com/electron/electron> |
| Node.js (runtime) | 20.x | MIT | © Node.js contributors | <https://nodejs.org> |
| CodeMirror (core, mode/lua, addon show-hint, addon lint) | 5.65.21 | MIT | © Marijn Haverbeke and others | <https://codemirror.net/5/> |
| luaparse | 0.3.1 | MIT | © Oskar Schöldström | <https://github.com/fstirlitz/luaparse> |
| GoldenLayout | 1.x | MIT | © 2014 deepstreamHub GmbH | <https://github.com/golden-layout/golden-layout> |
| litegraph.js | 0.7.18 | MIT | © 2014 Javi Agenjo | <https://github.com/jagenjo/litegraph.js> |
| jQuery | 1.12.4 | MIT | © jQuery Foundation and other contributors | <https://jquery.org> |
| Infinite Viewer | 0.29.1 | MIT | © Daybrush | <https://github.com/daybrush/infinite-viewer> |
| Moveable | 0.53.0 | MIT | © Daybrush | <https://github.com/daybrush/moveable> |
| moveable-helper | 0.3.0 | MIT | © Daybrush | <https://github.com/daybrush/moveable-helper> |
| Sortable | 1.15.2 | MIT | © SortableJS contributors | <https://github.com/SortableJS/Sortable> |
| Pickr | 1.9.1 | MIT | © Simon Werner (Simonwep) | <https://github.com/Simonwep/pickr> |
| QSC Plugin Encryption Tool | bundled | MIT | © 2026 QSC, LLC | `MODULES/TOOLS/PluginEncryptionTool/` (see `license.txt` there) |
| .NET Runtime (Windows x64) | 10.0.0 | MIT | © Microsoft Corporation | `MODULES/TOOLS/dotnet/` (bundled; see `LICENSE.txt` / `ThirdPartyNotices.txt` there) — <https://dotnet.microsoft.com> |

## MIT License (text of the licenses above)

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The same list is shown inside the application under **Help ▸ Licenses**.

## Notes

- The **QSC Plugin Encryption Tool** (`plugin_tool.dll` / `plugin_tool.exe`) is redistributed unmodified together
  with its `license.txt` (MIT © 2026 QSC, LLC). It is used to create encrypted `.qplugx2` plugin files.
- The **.NET 10 runtime** (`MODULES/TOOLS/dotnet/`, Windows x64) is redistributed unmodified together with its
  `LICENSE.txt` and `ThirdPartyNotices.txt`. It is required by the QSC Plugin Encryption Tool for the encrypted
  `.qplugx2` export.
- Example projects in `Beispiele/` were created with QPlug Designer. Plugins downloaded from third parties for
  compatibility testing are kept out of the repository (see `.gitignore`).
