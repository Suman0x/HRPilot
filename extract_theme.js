const fs = require('fs');

const file = 'downloaded_screens/HRPilot___Advanced_Enterprise_Gateway.html';
const html = fs.readFileSync(file, 'utf8');

const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
let styles = styleMatch ? styleMatch[1] : '';

const configMatch = html.match(/tailwind\.config\s*=\s*(\{[\s\S]*?\})\s*<\/script>/);
let config = configMatch ? configMatch[1] : '{}';

const tailwindConfig = `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  ${config.replace(/^\{|\}$/g, '')}
  plugins: [],
}`;

fs.writeFileSync('client/tailwind.config.js', tailwindConfig);

const existingCss = fs.readFileSync('client/src/index.css', 'utf8');
const newCss = existingCss + '\n' + styles;
fs.writeFileSync('client/src/index.css', newCss);

console.log('Updated tailwind and css');
