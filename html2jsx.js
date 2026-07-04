const fs = require('fs');
const glob = require('glob'); // npm install glob might be needed? we can just use fs.readdirSync

const files = fs.readdirSync('downloaded_screens').filter(f => f.endsWith('.html'));
if (!fs.existsSync('jsx_screens')) fs.mkdirSync('jsx_screens');

files.forEach(file => {
  let html = fs.readFileSync('downloaded_screens/' + file, 'utf8');
  
  // class to className
  html = html.replace(/class="/g, 'className="');
  // for to htmlFor
  html = html.replace(/for="/g, 'htmlFor="');
  
  // Self closing tags (img, input, hr, br, path, circle, polygon, rect, line, defs, svg)
  const selfClosing = ['img', 'input', 'hr', 'br', 'path', 'circle', 'polygon', 'rect', 'line'];
  selfClosing.forEach(tag => {
    const regex = new RegExp(`<${tag}([^>]*?)(?<!/)>`, 'g');
    html = html.replace(regex, `<${tag}$1 />`);
  });
  
  // Check for any inline styles if there are simple ones
  // In Stitch, sometimes there are inline styles like style="width: 100%"
  html = html.replace(/style="([^"]*)"/g, (match, p1) => {
    const styleObj = p1.split(';').reduce((acc, rule) => {
      if (!rule.trim()) return acc;
      const [key, value] = rule.split(':').map(s => s.trim());
      const camelKey = key.replace(/-([a-z])/g, g => g[1].toUpperCase());
      acc.push(`${camelKey}: "${value}"`);
      return acc;
    }, []);
    return `style={{ ${styleObj.join(', ')} }}`;
  });

  // SVG namespaces and attributes
  html = html.replace(/xmlns:xlink/g, 'xmlnsXlink');
  html = html.replace(/stroke-width/g, 'strokeWidth');
  html = html.replace(/stroke-linecap/g, 'strokeLinecap');
  html = html.replace(/stroke-linejoin/g, 'strokeLinejoin');
  html = html.replace(/fill-rule/g, 'fillRule');
  html = html.replace(/clip-rule/g, 'clipRule');

  fs.writeFileSync('jsx_screens/' + file.replace('.html', '.jsx'), html);
  console.log('Converted ' + file);
});
