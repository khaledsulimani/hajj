/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const iconsDir = path.join(__dirname, '../public/icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

function makeSVG(size) {
  const rx = Math.round(size * 0.2);
  const fontSize = Math.round(size * 0.45);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`,
    `  <rect width="${size}" height="${size}" fill="#1d6a96" rx="${rx}"/>`,
    `  <text x="50%" y="54%" font-family="sans-serif" font-size="${fontSize}" fill="white" text-anchor="middle" dominant-baseline="middle">&#x1F68C;</text>`,
    `</svg>`,
  ].join('\n');
}

fs.writeFileSync(path.join(iconsDir, 'icon-192.svg'), makeSVG(192));
fs.writeFileSync(path.join(iconsDir, 'icon-512.svg'), makeSVG(512));

console.log('SVG icons written to public/icons/');
