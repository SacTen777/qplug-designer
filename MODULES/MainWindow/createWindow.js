// createWindow.js – add/remove windows in the running layout (View menu)
function findExistingWindow(container, title) {
  if (container.type === 'component' && container.config.title === title) return true;
  if (container.contentItems) {
    for (var i = 0; i < container.contentItems.length; i++) {
      if (findExistingWindow(container.contentItems[i], title)) return true;
    }
  }
  return false;
}

function addWindow(title, componentName) {
  if (!myLayout.isInitialised) return;
  // toggle: existing -> remove
  if (findExistingWindow(myLayout.root, title)) {
    deleteWindow(title, componentName);
    return;
  }

  var rootRow = myLayout.root.contentItems[0];
  var type = (rootRow && rootRow.type === 'row') ? 'column' : 'row';

  var newConfig = {
    type: type,
    width: 25,
    content: [
      { type: 'component', componentName: componentName, title: title, isClosable: false }
    ]
  };

  try {
    if (rootRow) {
      rootRow.addChild(newConfig);
      var items = rootRow.contentItems;
      var newWidth = 100 / items.length;
      items.forEach(function (item) { item.config.width = newWidth; });
      myLayout.updateSize();
    } else {
      myLayout.root.addChild(newConfig);
      myLayout.updateSize();
    }
  } catch (e) {
    console.error('Error adding new window:', e);
  }
}

function deleteWindow(title, componentName) {
  if (!myLayout.isInitialised) return;

  function removeWindow(container) {
    if (container.type === 'component' &&
        container.config.title === title &&
        container.config.componentName === componentName) {
      var parent = container.parent;
      container.remove();
      // An emptied stack removes itself from the tree (isClosable:true) – only
      // clean up here when the container is still attached (otherwise GL throws).
      if (parent && parent.contentItems.length === 0 && parent.parent) {
        try { parent.remove(); } catch (e) { }
      }
      if (parent && parent.type === 'row') {
        var items = parent.contentItems;
        if (items.length > 0) {
          var newWidth = 100 / items.length;
          items.forEach(function (item) { item.config.width = newWidth; });
        }
      }
      return true;
    }
    if (container.contentItems) {
      for (var i = 0; i < container.contentItems.length; i++) {
        if (removeWindow(container.contentItems[i])) return true;
      }
    }
    return false;
  }

  try {
    if (removeWindow(myLayout.root)) {
      try { myLayout.updateSize(); } catch (e) { }
    }
  } catch (e) { }
}
