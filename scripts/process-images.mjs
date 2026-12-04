// 把 img/ 下当前主题使用的三张图压缩为 WebP，输出到 public/images/
// 与暗色主题一致：黑白书页 / 金色书洞 / 暖琥珀书页
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const src = path.join(process.cwd(), "img");
const dest = path.join(process.cwd(), "public", "images");
fs.mkdirSync(dest, { recursive: true });

const files = [
  { in: "mirkostoedter-library-7720589.jpg", out: "banner-library-v2.webp", width: 1920, quality: 80 },
  { in: "publicdomainpictures-books-2869.jpg", out: "banner-campus-v2.webp", width: 1920, quality: 80 },
  { in: "pezibear-book-8643905.jpg", out: "banner-square-v2.webp", width: 1920, quality: 80 },
  { in: "f636afc379310a55b3198ca7cd1d54a98226cffcba12.webp", out: "logo-placeholder.webp", width: 400, quality: 82 },
];

for (const f of files) {
  const input = path.join(src, f.in);
  const output = path.join(dest, f.out);
  if (!fs.existsSync(input)) {
    console.log(`跳过（不存在）: ${f.in}`);
    continue;
  }
  const info = await sharp(input).metadata();
  await sharp(input).resize({ width: f.width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(output);
  const before = (fs.statSync(input).size / 1048576).toFixed(2);
  const after = (fs.statSync(output).size / 1048576).toFixed(2);
  console.log(`${f.in} (${info.width}x${info.height}, ${before}MB) -> ${f.out} (${after}MB)`);
}
