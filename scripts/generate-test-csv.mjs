// 生成可直接导入的 CSV 测试数据到 public/samples/
// 注意：导入器按英文逗号简单切分，所有字段值都避开英文逗号（用中文标点）
// 用法：node scripts/generate-test-csv.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  CATEGORIES, BOOK_TITLES, PUBLISHERS, csvIsbn, csvCallNo, allSeedBooks, pick,
} from "./bulk-data.mjs";

const outDir = join(process.cwd(), "public", "samples");
mkdirSync(outDir, { recursive: true });
const HEADER = "isbn,call_number,title,author,publisher,publish_year,category_code,total_copies,location,price,source,acquisition_date";
const write = (name, rows) => {
  writeFileSync(join(outDir, name), `\uFEFF${HEADER}\n${rows.join("\n")}\n`, "utf8");
  console.log(`${name}: ${rows.length} 行数据`);
};

const flatTitles = CATEGORIES.flatMap((cat) => BOOK_TITLES[cat.code].map((title) => ({ cat, title })));

function bulkRow(batch, i) {
  const item = flatTitles[i % flatTitles.length];
  const edition = 2 + (i % 5);
  const isbn = csvIsbn(batch, i);
  const callNumber = csvCallNo(batch, i);
  return [
    isbn, callNumber, `${item.title}（第${edition}版）`,
    pick(["王建华", "李明远", "张思远", "陈晓彤", "刘志强", "赵雅婷", "周文博", "吴雨桐"], i),
    pick(PUBLISHERS, i),
    2012 + (i % 14),
    item.cat.code,
    1 + (i % 4),
    item.cat.location,
    (32 + (i % 11) * 7.5).toFixed(2),
    i % 7 === 0 ? "捐赠" : "采购",
    `2025-${String(1 + (i % 12)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`,
  ].join(",");
}

// 1) 大批新书 120 种 —— 直接上传即可新增 120 种书目
write("books-bulk-120.csv", Array.from({ length: 120 }, (_, i) => bulkRow(1, i)));

// 2) 再加 80 种 —— 测试分批导入与 ISBN 查重不冲突
write("books-bulk-80.csv", Array.from({ length: 80 }, (_, i) => bulkRow(2, i)));

// 3) 已有 ISBN 加复本 —— 测试「查重只加单册不建新书目」
const seedBooks = allSeedBooks().slice(0, 12);
write(
  "books-existing-add-copies.csv",
  seedBooks.map((b, i) => [
    b.isbn, b.callNumber, b.title, b.author, b.publisher, b.publishYear, b.category.code,
    1 + (i % 3), b.category.location, b.price, i % 4 === 0 ? "捐赠" : "采购", "2026-12-04",
  ].join(",")),
);

// 4) 异常用例 —— 验证跳过逻辑（4 行无效 + 8 行有效，其中两行 ISBN 相同用于查重）
const badRows = [
  `,Z900/BAD,没有ISBN的书,测试作者,科学出版社,2020,TP,2,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 1)},Z901/BAD,,测试作者,科学出版社,2020,TP,2,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 2)},Z902/BAD,册数为零,测试作者,科学出版社,2020,TP,0,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 3)},Z903/BAD,册数为负,测试作者,科学出版社,2020,TP,-1,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 4)},,省略索书号自动补ISBN,测试作者,科学出版社,2020,TP,2,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 5)},Z905/BAD,未知分类号,测试作者,科学出版社,2020,ZZ,3,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 6)},Z906/BAD,正常导入甲,测试作者,科学出版社,2020,TP,2,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 6)},Z907/BAD,正常导入乙同ISBN,测试作者,科学出版社,2020,TP,3,三楼A区,30.00,采购,2026-12-04`,
  `${csvIsbn(3, 7)},Z908/BAD,正常导入丙,测试作者,科学出版社,2021,F,1,二楼经济区,45.00,捐赠,2026-12-04`,
  `${csvIsbn(3, 8)},Z909/BAD,正常导入丁,测试作者,科学出版社,2022,I,1,一楼文学区,52.00,采购,2026-12-04`,
  `${csvIsbn(3, 9)},Z910/BAD,正常导入戊,测试作者,科学出版社,2023,K,1,四楼历史区,66.00,采购,2026-12-04`,
  `${csvIsbn(3, 10)},Z911/BAD,正常导入己,测试作者,科学出版社,2024,O,1,四楼数理区,58.00,采购,2026-12-04`,
];
write("books-error-cases.csv", badRows);
console.log("异常用例预期：跳过第 2/3/4/5 行（表头不算）；其余 8 行导入，其中两行 ISBN 相同触发查重加册");
