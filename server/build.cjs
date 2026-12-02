const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'public');
fs.mkdirSync(out, {recursive: true});
for (const name of ['index.html', 'robots.txt', 'sitemap.xml', 'styles.css', 'script.js', 'memories-pdf.js', 'memories-config.js', 'memories-submit.js', 'translations.js', 'layout.js']) {
  fs.copyFileSync(path.join(root, name), path.join(out, name));
}
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), {recursive: true});
