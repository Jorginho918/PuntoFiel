// Genera los íconos de la app (un sello crema sobre fondo café) sin librerías de imágenes.
// Uso (desde clientes/):  node scripts/generar-iconos.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const CAFE = [0x6f, 0x4e, 0x37];
const CREMA = [0xf5, 0xef, 0xe6];

const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = TABLA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloque(tipo, datos) {
  const cabecera = Buffer.from(tipo, "ascii");
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([cabecera, datos])));
  return Buffer.concat([largo, cabecera, datos, crc]);
}

function codificarPng(tam, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tam, 0);
  ihdr.writeUInt32BE(tam, 4);
  ihdr[8] = 8; // 8 bits por canal
  ihdr[9] = 6; // RGBA
  const filas = Buffer.alloc(tam * (tam * 4 + 1));
  for (let y = 0; y < tam; y++) {
    filas[y * (tam * 4 + 1)] = 0; // sin filtro
    rgba.copy(filas, y * (tam * 4 + 1) + 1, y * tam * 4, (y + 1) * tam * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque("IHDR", ihdr),
    bloque("IDAT", deflateSync(filas)),
    bloque("IEND", Buffer.alloc(0)),
  ]);
}

/** Anillo crema (el sello) con un punto al centro, sobre fondo café. Margen amplio: sirve como ícono "maskable". */
function dibujar(tam) {
  const pixeles = Buffer.alloc(tam * tam * 4);
  const centro = tam / 2;
  const muestras = 3;
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      let crema = 0;
      for (let sy = 0; sy < muestras; sy++) {
        for (let sx = 0; sx < muestras; sx++) {
          const d = Math.hypot(x + (sx + 0.5) / muestras - centro, y + (sy + 0.5) / muestras - centro) / tam;
          if ((d >= 0.24 && d <= 0.33) || d <= 0.12) crema++;
        }
      }
      const t = crema / (muestras * muestras);
      const i = (y * tam + x) * 4;
      for (let c = 0; c < 3; c++) pixeles[i + c] = Math.round(CAFE[c] * (1 - t) + CREMA[c] * t);
      pixeles[i + 3] = 255;
    }
  }
  return pixeles;
}

mkdirSync("public", { recursive: true });
for (const [archivo, tam] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
]) {
  writeFileSync(`public/${archivo}`, codificarPng(tam, dibujar(tam)));
  console.log(`public/${archivo} (${tam}x${tam})`);
}
