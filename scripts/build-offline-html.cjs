const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'index.html'));
const runtimeUrl = new URL('./assets/design-support.js', fileUrl);

function readAsset(url, encoding) {
  if (url.protocol !== 'file:' || url.host) {
    throw new Error('Expected a local asset: ' + url.href);
  }
  return fs.readFileSync(url, encoding);
}

function attr(tag, name) {
  const match = tag.match(new RegExp('\\s' + name + '\\s*=\\s*(["\'])(.*?)\\1', 'i'));
  return match && match[2];
}

function buildOfflineHtml() {
  // Use DCLogic's native-tag aliases before the browser can reorder its control tags.
  const html = fs.readFileSync(fileUrl, 'utf8').replace(/<x-dc\b[\s\S]*?<\/x-dc>/i, (template) =>
    template.replace(/(<\/?)(select|table|tbody|thead|tfoot|tr|td|th|caption)(?=[\s>])/gi, '$1sc-raw-$2')
  );
  return html.replace(
    /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<link\b[^>]*>/gi,
    (tag) => {
      if (/^<script\b/i.test(tag)) {
        const open = tag.slice(0, tag.indexOf('>') + 1);
        const src = attr(open, 'src');
        if (!src) {
          return /navigator\.serviceWorker\.register\s*\(/.test(tag) ? '' : tag;
        }
        const url = new URL(src, fileUrl);
        const code = readAsset(url, 'utf8').replace(/<\/script/gi, (end) => end.replace('/', '\\/'));
        // DCLogic can use the parsed template without fetching the page again.
        const resources = url.pathname === runtimeUrl.pathname
          ? '<script>window.__resources = {};</script>\n' : '';
        return resources + open.replace(/\s+src\s*=\s*(["'])(.*?)\1/i, '') + '\n' + code + '\n</script>';
      }
      if (/^<link\b/i.test(tag)) {
        const rel = attr(tag, 'rel');
        const href = attr(tag, 'href');
        const url = new URL(href, fileUrl);
        if (rel === 'manifest' || url.hostname === 'fonts.googleapis.com') return '';
        if (rel === 'stylesheet') return '<style>\n' + readAsset(url, 'utf8') + '\n</style>';
        const mime = { '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(url.pathname)];
        if (!mime) throw new Error('Unsupported link in the app shell: ' + tag);
        const data = 'data:' + mime + ';base64,' + readAsset(url).toString('base64');
        return tag.replace(href, data);
      }
      return tag;
    }
  );
}

if (require.main === module) {
  const html = buildOfflineHtml();
  const dir = path.join(root, 'dist');
  const output = path.join(dir, '课程超市-离线版.html');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(output, html);
  console.log(output + ' (' + Buffer.byteLength(html) + ' bytes)');
}

module.exports = { buildOfflineHtml };
