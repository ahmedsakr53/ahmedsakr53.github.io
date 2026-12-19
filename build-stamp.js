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
console.log('stamped ' + n + ' refs with ' + v);
