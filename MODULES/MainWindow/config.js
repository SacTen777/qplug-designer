// config.js – default GoldenLayout arrangement (= the user's "Workspace 1")
// NOTE: only components may be isClosable:false. Stacks/rows/columns must stay
// isClosable:true (GoldenLayout default, same as the reference app) – otherwise an
// emptied stack is never removed from the tree and stays behind as an empty pane
// ("hole") after dragging its last tab away. The close buttons stay hidden via
// settings.showCloseIcon:false.
//
// Arrangement (widths/heights in percent, taken from the saved workspace):
//   row
//     column 21.7 | Plugin Setup (38.4) / Layers (36.6) / Pages (25.0)
//     column 78.3 | row 51.1: UI Editor (70.8) | Properties (29.2)
//                   row 48.9: Schematic (56.7) | Script Editor (43.3)
var config2 = {
  settings: {
    showMaximiseIcon: false,
    showCloseIcon: false,
    showPopoutIcon: false,
    hasHeaders: true
  },
  dimensions: {
    // small minimums + a tiny drag proxy make pane dragging smooth (reference values)
    minItemWidth: 20,
    minItemHeight: 20,
    headerHeight: 22,
    borderWidth: 5,
    dragProxyWidth: 100,
    dragProxyHeight: 10
  },
  content: [
    {
      type: 'row',
      content: [
        {
          type: 'column',
          width: 21.7,
          content: [
            { type: 'stack', isClosable: true, height: 38.4, content: [
              { type: 'component', componentName: 'Window3', title: 'Plugin Setup', isClosable: false }
            ]},
            { type: 'stack', isClosable: true, height: 36.6, content: [
              { type: 'component', componentName: 'Window2', title: 'Layers', isClosable: false }
            ]},
            { type: 'stack', isClosable: true, height: 25.0, content: [
              { type: 'component', componentName: 'Window6', title: 'Pages', isClosable: false }
            ]}
          ]
        },
        {
          type: 'column',
          width: 78.3,
          content: [
            {
              type: 'row',
              height: 51.1,
              content: [
                { type: 'stack', isClosable: true, width: 70.8, content: [
                  { type: 'component', componentName: 'Window1', title: 'UI Editor', isClosable: false }
                ]},
                { type: 'stack', isClosable: true, width: 29.2, content: [
                  { type: 'component', componentName: 'Window4', title: 'Properties', isClosable: false }
                ]}
              ]
            },
            {
              type: 'row',
              height: 48.9,
              content: [
                { type: 'stack', isClosable: true, width: 56.7, content: [
                  { type: 'component', componentName: 'Window7', title: 'Schematic', isClosable: false }
                ]},
                { type: 'stack', isClosable: true, width: 43.3, content: [
                  { type: 'component', componentName: 'Window5', title: 'Script Editor', isClosable: false }
                ]}
              ]
            }
          ]
        }
      ]
    }
  ]
};
