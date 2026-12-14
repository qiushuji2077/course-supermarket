const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const {execFile} = require('node:child_process');
const {promisify} = require('node:util');

// Load the real app in an iframe so even headless Chrome's minimum window
// width cannot silently turn the 390px regression into a wider-viewport test.
async function probe(frame) {
  const pause = () => new Promise(resolve => setTimeout(resolve, 100));
  try {
    for (let i = 0; i < 80 && (frame.contentDocument.readyState !== 'complete' ||
      !frame.contentDocument.querySelector('.outline-box')); i++) await pause();
    await pause(); // Let layout and hit-testing catch up with the initial focus.
    const doc = frame.contentDocument, win = frame.contentWindow;
    const dialog = doc.querySelector('.detail-dialog');
    const close = dialog.querySelector('[aria-label="关闭详情"]');
    const body = dialog.querySelector('.detail-body');
    const scroller = body.scrollHeight > body.clientHeight + 1 ? body : dialog;
    const snapshot = () => {
      const r = close.getBoundingClientRect();
      const hit = doc.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return {top: r.top, bottom: r.bottom, left: r.left, right: r.right,
        width: r.width, height: r.height, clickable: !!hit && close.contains(hit),
        scrollTop: scroller.scrollTop};
    };
    let keyboardScroller = close.parentElement;
    while (keyboardScroller && !(keyboardScroller.scrollHeight > keyboardScroller.clientHeight + 1 &&
      /auto|scroll/.test(win.getComputedStyle(keyboardScroller).overflowY))) keyboardScroller = keyboardScroller.parentElement;
    const result = {width: win.innerWidth, height: win.innerHeight,
      title: dialog.querySelector('h2').textContent,
      keyboardScrollsDialog: doc.activeElement === close && keyboardScroller === dialog,
      scroller: scroller === dialog ? 'dialog' : 'body', before: snapshot(), positions: []};
    for (const ratio of [0.5, 1]) {
      scroller.scrollTop = (scroller.scrollHeight - scroller.clientHeight) * ratio;
      await pause();
      result.positions.push(snapshot());
    }
    if (win.innerWidth <= 760) close.click();
    else doc.dispatchEvent(new win.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await pause();
    result.closed = !doc.querySelector('.detail-dialog');
    result.backgroundUnlocked = doc.body.style.overflow !== 'hidden';
    document.querySelector('pre').textContent = JSON.stringify(result);
  } catch (error) {
    document.querySelector('pre').textContent = JSON.stringify({error: error.message});
  }
}

for (const width of [390, 1440]) {
  test(`course detail scrolling and dismissal at ${width}px`, {timeout: 60000}, async t => {
    const root = path.resolve(__dirname, '..');
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/__layout-test') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(`<!doctype html><iframe width="${width}" height="844" src="/index.html#course=KX-038"></iframe><pre></pre><script>(${probe})(document.querySelector('iframe'))</script>`);
        return;
      }
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      try {
        const data = await fs.readFile(file);
        const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml'};
        res.setHeader('Content-Type', (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
        res.end(data);
      } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
    const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'course-detail-test-'));
    t.after(() => fs.rm(profile, {recursive: true, force: true}));
    const {stdout} = await promisify(execFile)(process.env.CHROME_BIN || 'google-chrome', [
      '--headless', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run',
      '--user-data-dir=' + profile, '--window-size=1600,1000',
      '--virtual-time-budget=12000', '--dump-dom',
      `http://127.0.0.1:${server.address().port}/__layout-test`
    ], {timeout: 50000, maxBuffer: 1024 * 1024});
    const match = stdout.match(/<pre>([^<]+)<\/pre>/);
    assert.ok(match, 'browser must report layout measurements');
    const result = JSON.parse(match[1]);
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.width, width);
    assert.ok(result.title.trim(), 'real course details must render');
    assert.ok(result.before.clickable, 'close button starts reachable: ' + JSON.stringify(result));
    assert.ok(result.positions.every(p => p.scrollTop > 100), 'long outline must really scroll');
    if (width === 390) {
      assert.ok(result.keyboardScrollsDialog, 'focused close button keeps the outline in its keyboard-scroll ancestor');
      for (const p of result.positions) {
        assert.ok(p.top >= 0 && p.bottom <= result.height && p.left >= 0 && p.right <= width,
          'close button stays fully inside the viewport');
        assert.ok(p.width >= 44 && p.height >= 44, 'touch target remains at least 44px');
        assert.ok(p.clickable, 'outline content cannot cover the close button');
        assert.ok(Math.abs(p.top - result.before.top) < 1, 'close button stays put throughout scrolling');
      }
    } else {
      assert.equal(result.scroller, 'dialog', 'desktop retains whole-dialog scrolling');
      assert.ok(result.positions[1].top < result.before.top - 100, 'desktop header scrolling is unchanged');
    }
    assert.ok(result.closed, 'mobile close button / desktop Escape dismisses details after scrolling');
    assert.ok(result.backgroundUnlocked, 'closing restores background scrolling');
  });
}
