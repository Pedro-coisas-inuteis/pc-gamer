// Extrai os recortes de arte (pixel art) das imagens de referência do Finanças+
// e gera o ícone do aplicativo. Os PNGs finais ficam versionados no repositório;
// este script só é necessário para regerá-los.
//
// Uso: FINANCAS_REF_DIR="caminho/para/pasta" node scripts/extract-assets.mjs
// A pasta deve conter ref-1.png (painel), ref-2.png (login) e ref-3.png (investimentos).
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const refDir =
  process.env.FINANCAS_REF_DIR || "C:/Users/Pedrao/AppData/Local/Temp/opencode/financas-ref";
const assetsDir = resolve(root, "src/renderer/src/assets");
const iconsDir = resolve(assetsDir, "icons");
const buildDir = resolve(root, "build");

if (!existsSync(join(refDir, "ref-1.png"))) {
  console.error("Imagens de referência não encontradas em:", refDir);
  process.exit(1);
}

mkdirSync(iconsDir, { recursive: true });
mkdirSync(buildDir, { recursive: true });

const ref = (name) => join(refDir, name);
const cache = new Map();
async function loadRaw(file) {
  if (!cache.has(file)) {
    cache.set(file, await sharp(ref(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  return cache.get(file);
}

/** Recorta uma região de uma referência e devolve { data, width, height } (RGBA). */
async function cropRaw(file, left, top, width, height) {
  const { data, info } = await loadRaw(file);
  const out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const src = ((top + y) * info.width + (left + x)) * 4;
      const dst = (y * width + x) * 4;
      out[dst] = data[src];
      out[dst + 1] = data[src + 1];
      out[dst + 2] = data[src + 2];
      out[dst + 3] = 255;
    }
  }
  return { data: out, width, height };
}

/**
 * Remove o fundo uniforme (creme ou azul-marinho) por flood fill a partir das bordas,
 * preservando cores claras que estejam dentro do desenho (olhos, brilhos etc.).
 */
function floodTransparent(data, width, height, threshold) {
  const bg = [data[0], data[1], data[2]];
  const dist = (i) => {
    const dr = data[i] - bg[0];
    const dg = data[i + 1] - bg[1];
    const db = data[i + 2] - bg[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };
  const visited = new Uint8Array(width * height);
  const stack = [];
  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    if (dist(p * 4) > threshold) return;
    visited[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    data[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p - x) / width;
    tryPush(x + 1, y);
    tryPush(x - 1, y);
    tryPush(x, y + 1);
    tryPush(x, y - 1);
  }
}

async function savePng(data, width, height, outPath) {
  await sharp(data, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 9 }).toFile(outPath);
}

// ---------------------------------------------------------------------------
// 1. Recortes grandes usados na interface (logo, cena de login, avatar etc.)
// ---------------------------------------------------------------------------
const bigCrops = [
  // [arquivo origem, saída, left, top, width, height, transparente?]
  ["ref-1.png", "logo-piggy.png", 43, 34, 197, 154, false],
  ["ref-1.png", "sidebar-chart.png", 38, 699, 205, 198, false],
  ["ref-2.png", "login-scene.png", 0, 0, 806, 941, false],
  // O card de login usa exatamente o mesmo creme do fundo do recorte.
  ["ref-2.png", "login-logo.png", 869, 120, 248, 173, false],
  ["ref-1.png", "avatar.png", 320, 23, 77, 73, true],
];

for (const [src, out, left, top, width, height, transparent] of bigCrops) {
  const crop = await cropRaw(src, left, top, width, height);
  if (transparent) floodTransparent(crop.data, width, height, 60);
  await savePng(crop.data, width, height, join(assetsDir, out));
  console.log("asset:", out);
}

// ---------------------------------------------------------------------------
// 2. Ícones coloridos extraídos das referências (fundo vira transparente)
// ---------------------------------------------------------------------------
const iconCrops = [
  // nome, arquivo, left, top, width, height, tolerância do fundo
  ["wallet", "ref-1.png", 325, 150, 83, 81, 42],
  ["circle-up", "ref-1.png", 670, 146, 80, 82, 42],
  ["circle-down", "ref-1.png", 1016, 146, 80, 82, 42],
  ["star", "ref-1.png", 1360, 148, 80, 82, 42],
  ["chart-mini", "ref-1.png", 327, 317, 45, 46, 42],
  ["clipboard", "ref-1.png", 1027, 316, 38, 48, 42],
  ["target-mini", "ref-1.png", 326, 706, 40, 42, 42],
  ["bulb-small", "ref-1.png", 1040, 704, 35, 46, 42],
  ["bulb-big", "ref-1.png", 1060, 778, 116, 100, 95],
  ["gamepad", "ref-1.png", 332, 764, 74, 55, 42],
  ["plane", "ref-1.png", 332, 835, 75, 67, 42],
  ["bitcoin", "ref-3.png", 331, 220, 81, 80, 42],
  ["stocks", "ref-3.png", 330, 326, 82, 72, 42],
  ["piggy", "ref-3.png", 330, 416, 84, 85, 42],
  ["gamepad-big", "ref-3.png", 1032, 247, 128, 97, 42],
  ["plane-big", "ref-3.png", 1037, 413, 123, 90, 42],
  ["bars-heading", "ref-3.png", 325, 140, 60, 56, 42],
  ["target-heading", "ref-3.png", 1023, 138, 66, 59, 42],
  ["trend-heading", "ref-3.png", 323, 581, 57, 47, 42],
];

for (const [name, src, left, top, width, height, threshold] of iconCrops) {
  const crop = await cropRaw(src, left, top, width, height);
  floodTransparent(crop.data, width, height, threshold);
  await savePng(crop.data, width, height, join(iconsDir, `${name}.png`));
  console.log("icon:", name);
}

// ---------------------------------------------------------------------------
// 3. Ícone do aplicativo (512x512): porquinho em fundo azul-marinho
// ---------------------------------------------------------------------------
{
  const size = 512;
  const logo = await sharp(join(assetsDir, "logo-piggy.png"))
    .resize({ width: 440, kernel: "nearest" })
    .png()
    .toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const left = Math.round((size - (logoMeta.width || 440)) / 2);
  const top = Math.round((size - (logoMeta.height || 340)) / 2);
  const bgSvg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">` +
      `<rect width="${size}" height="${size}" rx="96" fill="#0f1116"/>` +
      `<rect x="10" y="10" width="${size - 20}" height="${size - 20}" rx="88" fill="none" stroke="#63d9a6" stroke-width="10"/>` +
      `</svg>`,
  );
  await sharp(bgSvg)
    .composite([{ input: logo, left, top }])
    .png({ compressionLevel: 9 })
    .toFile(join(buildDir, "icon.png"));
  console.log("icon: build/icon.png");
}
