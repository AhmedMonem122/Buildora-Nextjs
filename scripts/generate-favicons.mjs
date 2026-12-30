import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Buildora">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14906b"/>
      <stop offset="1" stop-color="#0a4a38"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#bg)"/>
  <path d="M21 17v30M21 17h13.5a7.5 7.5 0 0 1 0 15H21M21 32h15.5a7.5 7.5 0 0 1 0 15H21" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="43" y="11" width="10" height="10" rx="3" fill="#f2b34b"/>
</svg>`;

mkdirSync("app", { recursive: true });
mkdirSync("public", { recursive: true });
writeFileSync("app/icon.svg", svg);
writeFileSync("public/apple-icon.svg", svg);

const render = (size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

const pngs = {};
for (const size of [16, 32, 48, 180, 192, 512]) pngs[size] = await render(size);

writeFileSync("app/icon.png", pngs[512]);
writeFileSync("app/apple-icon.png", pngs[180]);
writeFileSync("public/icon-192.png", pngs[192]);
writeFileSync("public/icon-512.png", pngs[512]);

// Multi-size ICO (16, 32, 48) with embedded PNG payloads
const icoSizes = [16, 32, 48];
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoSizes.length, 4);
const entries = [];
let offset = 6 + 16 * icoSizes.length;
for (const size of icoSizes) {
  const data = pngs[size];
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size === 256 ? 0 : size, 0);
  entry.writeUInt8(size === 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(data.length, 8);
  entry.writeUInt32LE(offset, 12);
  entries.push(entry);
  offset += data.length;
}
const ico = Buffer.concat([header, ...entries, ...icoSizes.map((s) => pngs[s])]);
writeFileSync("app/favicon.ico", ico);
console.log("Generated favicon assets:", Object.keys(pngs).join(", "), "+ favicon.ico");
