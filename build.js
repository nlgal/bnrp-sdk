const fs = require('fs');
const path = require('path');

const SDK_DIR = '/home/user/workspace/bnrp-sdk';
const SRC = path.join(SDK_DIR, 'src');
const DIST = path.join(SDK_DIR, 'dist');

// JS bundle
const header = `/**
 * BNRP Component SDK — Bundled
 * @package @btcnative/bnrp-sdk
 * @version 0.1.0
 * @license MIT
 * @description Vanilla JS + CSS component SDK for Bitcoin Name Resolution Protocol (BNRP)
 * API: https://api.bnrp.name/v1/
 */
/* globals window, document, fetch, navigator */
'use strict';

`;

const jsFiles = [
  'BnrpProfileEditor.js',
  'BnrpSubnameMintForm.js',
  'BnrpResolver.js',
];

let jsBundled = header;
for (const f of jsFiles) {
  const src = fs.readFileSync(path.join(SRC, f), 'utf8');
  jsBundled += `\n/* ===== ${f} ===== */\n` + src + '\n';
}

// Append version tag
jsBundled += `\n/* ===== SDK Version Tag ===== */\nif (typeof window !== 'undefined') { window.BNRP_SDK_VERSION = '0.1.0'; }\n`;

fs.writeFileSync(path.join(DIST, 'bnrp-sdk.js'), jsBundled, 'utf8');
console.log('✓ dist/bnrp-sdk.js written (' + Buffer.byteLength(jsBundled, 'utf8') + ' bytes)');

// CSS bundle
const cssHeader = `/**
 * BNRP Component SDK — Styles
 * @package @btcnative/bnrp-sdk
 * @version 0.1.0
 * @license MIT
 */
`;

const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');
const cssBundled = cssHeader + css;

fs.writeFileSync(path.join(DIST, 'bnrp-sdk.css'), cssBundled, 'utf8');
console.log('✓ dist/bnrp-sdk.css written (' + Buffer.byteLength(cssBundled, 'utf8') + ' bytes)');
