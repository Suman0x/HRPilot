const fs = require('fs');
const https = require('https');

const data = JSON.parse(fs.readFileSync('C:\\Users\\suman\\.gemini\\antigravity\\brain\\acde425e-c5fc-4d9a-934d-c009bfe90cb3\\.system_generated\\steps\\9\\output.txt', 'utf8'));

if (!fs.existsSync('downloaded_screens')) {
  fs.mkdirSync('downloaded_screens');
}

data.screens.forEach(screen => {
  if (screen.htmlCode && screen.htmlCode.downloadUrl) {
    const filename = `downloaded_screens/${screen.title.replace(/[^a-zA-Z0-9]/g, '_')}.html`;
    https.get(screen.htmlCode.downloadUrl, (res) => {
      let html = '';
      res.on('data', chunk => html += chunk);
      res.on('end', () => {
        fs.writeFileSync(filename, html);
        console.log(`Downloaded ${filename}`);
      });
    }).on('error', err => {
      console.error(`Error downloading ${screen.title}:`, err.message);
    });
  }
});
