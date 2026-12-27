/* Stamps every asset reference with the current build version, so a fix can never sit behind a cached file.
   Run by build.sh before minifying. */
const fs = require('fs');
let v = '0';
try { v = JSON.parse(fs.readFileSync('version.json', 'utf8')).v || '0'; } catch (e) { v = String(Date.now()); }
const files = ['index.html', 'app.js', 'academy.js', 'academy-exam.js'];
let n = 0;
for (const f of files) {
  if (!fs.existsSync(f)) continue;
  const s = fs.readFileSync(f, 'utf8');
  const out = s.replace(/(\.(?:js|css)\?v=)[0-9A-Za-z._-]+/g, (m, p) => { n++; return p + v; });
  if (out !== s) fs.writeFileSync(f, out);
}
// meta pf-build must match version.json, otherwise every load thinks it is out of date and reloads
try {
  const idx = 'index.html';
  let h = fs.readFileSync(idx, 'utf8');
  const h2 = h.replace(/(<meta name="pf-build" content=")[^"]*(")/, '$1' + v + '$2');
  if (h2 !== h) { fs.writeFileSync(idx, h2); n++; }
} catch (e) { }
// sw.js bytes must change on every release so the browser installs the new worker
try {
  let sw = fs.readFileSync('sw.js', 'utf8').replace(/^\/\* build: [^*]*\*\/\n/, '');
  fs.writeFileSync('sw.js', '/* build: ' + v + ' */\n' + sw);
} catch (e) { }
console.log('stamped ' + n + ' refs with ' + v);
