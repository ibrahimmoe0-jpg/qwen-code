// Bundles index.html and its js/ files into one self-contained HTML file.
// Usage: node tools/build.cjs [output.html]   (default: dist/super-fury.html)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = process.argv[2] || path.join(root, 'dist', 'super-fury.html');
const html = fs
  .readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script src="(js\/[\w.-]+\.js)"><\/script>/g, (_, src) => {
    const code = fs.readFileSync(path.join(root, src), 'utf8');
    if (/<\/script/i.test(code))
      throw new Error(`${src} contains a closing script tag`);
    return `<script>\n${code}</script>`;
  });
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`${out} (${Math.round(html.length / 1024)} KB)`);
