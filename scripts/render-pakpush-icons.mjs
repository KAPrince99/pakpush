import fs from "node:fs";
import sharp from "sharp";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <path d="M50 10 L90 50 L50 90 L10 50 Z" stroke="#111315" stroke-width="7" stroke-linejoin="round"/>
  <path d="M50 10 L10 50" stroke="#1678b8" stroke-width="11" stroke-linecap="round"/>
</svg>`;

async function png(size) {
  return sharp(Buffer.from(svg))
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

function pngToIco(pngBuffer) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const entry = Buffer.alloc(16);
  entry[0] = 32;
  entry[1] = 32;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuffer.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, pngBuffer]);
}

const icon512 = await png(512);
const icon170 = await png(170);
const icon32 = await png(32);
const icon180 = await png(180);

fs.writeFileSync("app/icon.png", icon512);
fs.writeFileSync("app/apple-icon.png", icon180);
fs.writeFileSync("public/pakpush-mark-v4.png", icon170);
fs.writeFileSync("public/favicon-32.png", icon32);
fs.writeFileSync("app/favicon.ico", pngToIco(icon32));

console.log("updated app/icon.png, app/apple-icon.png, app/favicon.ico");
