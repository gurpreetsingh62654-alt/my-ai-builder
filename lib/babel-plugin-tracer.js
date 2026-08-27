module.exports = function({ types: t }) {
  return {
    visitor: {
      JSXOpeningElement(path, state) {
        // Skip elements that do not have location data
        if (!path.node.loc) return;
        
        const line = path.node.loc.start.line;
        const fileName = state.file.opts.filename || 'App.tsx';
        
        // Extract just the file name from the absolute path
        const shortName = fileName.split(/[\\/]/).pop();
        
        // Inject a hidden data attribute mapping the UI to the source code
        path.node.attributes.push(
          t.jsxAttribute(
            t.jsxIdentifier('data-component-source'),
            t.stringLiteral(`${shortName}:${line}`)
          )
        );
      }
    }
  };
};