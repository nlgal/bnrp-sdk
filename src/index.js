/**
 * BNRP Component SDK — Entry Point
 * Exports all components and version information.
 *
 * @package @btcnative/bnrp-sdk
 * @version 0.1.0
 */

// Components are defined as IIFEs that attach to the global scope.
// This index file is used for bundling and as the ES module entry point
// when components are refactored to use proper modules.

// Re-export for environments that support CommonJS / bundlers
if (typeof module !== 'undefined' && module.exports) {
  // Require each component (they will attach to `this` which is module scope)
  require('./BnrpProfileEditor');
  require('./BnrpSubnameMintForm');
  require('./BnrpResolver');

  module.exports = {
    BnrpProfileEditor: global.BnrpProfileEditor,
    BnrpSubnameMintForm: global.BnrpSubnameMintForm,
    BnrpResolver: global.BnrpResolver,
    version: '0.1.0',
    BNRP_API: 'https://api.bnrp.name/v1',
  };
}

// Version tag accessible on the global namespace
if (typeof window !== 'undefined') {
  window.BNRP_SDK_VERSION = '0.1.0';
}
