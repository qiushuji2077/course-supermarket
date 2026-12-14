const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { buildOfflineHtml } = require('../scripts/build-offline-html.cjs');

test('standalone HTML embeds the current app scripts, styles and icons without PWA or font requests', () => {
  const source = fs.readFileSync('index.html', 'utf8');
  const html = buildOfflineHtml();
  const scripts = Array.from(html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi));
  const assets = Array.from(source.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g), ([, file]) =>
    fs.readFileSync(file, 'utf8').replace(/<\/script/gi, (end) => end.replace('/', '\\/'))
  );
  assert.ok(assets.length > 0);
  assert.deepEqual(
    scripts.filter(([, attrs, code]) => !attrs && code.startsWith('\n')).map(([, , code]) => code.slice(1, -1)),
    assets
  );
  assert.ok(scripts.some(([, attrs]) => attrs.includes('data-dc-script')));
  assert.match(html, /<sc-raw-tbody>\s*<sc-for list="{{receiptRows}}"[^>]*>\s*<sc-raw-tr>/);
  const resourcesAt = html.indexOf('window.__resources = {};');
  assert.ok(resourcesAt >= 0 && resourcesAt < html.indexOf(fs.readFileSync('assets/design-support.js', 'utf8')));
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=|<link\b[^>]*(?:rel="manifest"|fonts\.googleapis\.com)|navigator\.serviceWorker\.register\(/i);
  assert.ok(html.includes('<style>\n' + fs.readFileSync('assets/design-responsive.css', 'utf8') + '\n</style>'));
  for (const [file, mime] of [
    ['assets/favicon.svg', 'image/svg+xml'],
    ['assets/favicon-32.png', 'image/png'],
    ['assets/apple-touch-icon.png', 'image/png']
  ]) {
    assert.ok(html.includes('href="data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64') + '"'));
  }
});
