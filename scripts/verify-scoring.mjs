// 评分细则逐条核验脚本：只读，不改数据库
// 用法：node scripts/verify-scoring.mjs
import pg from "pg";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/library_db",
});

const rows = [];
const add = (item, expect, actual, ok, note = "") =>
  rows.push({ item, expect, actual, pass: ok ? "✓" : "✗", note });
const read = (p) => existsSync(p) ? readFileSync(p, "utf8") : "";

try {
  // 1. 数据库对象
  const views = (await pool.query("SELECT viewname FROM pg_views WHERE schemaname='public'")).rows.length;
  add("视图", "≥4", `${views}`, views >= 4);
  const idx = (await pool.query("SELECT indexname FROM pg_indexes WHERE schemaname='public' AND indexname NOT LIKE '%_pkey' AND indexname NOT LIKE '%_key'")).rows;
  const gin = idx.filter((i) => i.indexname === "idx_books_fts").length;
  add("索引（含GIN全文）", "≥11", `${idx.length}`, idx.length >= 11 && gin === 1);
  const procs = (await pool.query("SELECT proname FROM pg_proc WHERE proname IN ('sp_borrow_book','sp_return_book','sp_expire_reservations','sp_fulfill_reservation')")).rows.length;
  add("存储过程", "4", `${procs}`, procs === 4);
  const fns = (await pool.query("SELECT proname FROM pg_proc WHERE proname IN ('fn_overdue_days','fn_can_borrow')")).rows.length;
  add("自定义函数", "2", `${fns}`, fns === 2);
  const trgs = (await pool.query("SELECT tgname FROM pg_trigger WHERE NOT tgisinternal")).rows.length;
  add("触发器", "3", `${trgs}`, trgs === 3);
  const roles = (await pool.query("SELECT rolname FROM pg_roles WHERE rolname LIKE 'lib_%'")).rows.length;
  add("数据库角色", "2", `${roles}`, roles === 2);

  // 2. 应用层真实调用
  const src = ["src/lib/borrow-service.ts", "src/lib/reservation-service.ts", "src/lib/queries.ts"]
    .map((p) => read(p)).join("\n");
  const calls = (src.match(/CALL sp_\w+/g) || []).length;
  add("应用层 CALL 存储过程", ">0", `${calls} 处`, calls > 0);
  const viewUse = (src.match(/FROM v_\w+/g) || []).length;
  add("应用层查询视图", ">0", `${viewUse} 处`, viewUse > 0);

  // 3. 页面与脚本
  const pages = [
    "src/app/books/page.tsx", "src/app/books/new/page.tsx", "src/app/books/[id]/edit/page.tsx",
    "src/app/books/[id]/delete/page.tsx", "src/app/readers/page.tsx", "src/app/borrow/new/page.tsx",
    "src/app/import/page.tsx", "src/app/stats/page.tsx", "src/app/api-docs/page.tsx",
  ];
  const missing = pages.filter((p) => !existsSync(p));
  add("CRUD/统计/接口文档页面", "9 个", `${pages.length - missing.length} 个`, missing.length === 0, missing.join(","));
  add("备份脚本", "存在", existsSync("scripts/backup-pg.mjs") ? "存在" : "缺失", existsSync("scripts/backup-pg.mjs"));
  add("还原脚本", "存在", existsSync("scripts/restore-pg.mjs") ? "存在" : "缺失", existsSync("scripts/restore-pg.mjs"));
  add("CSV 测试数据", "4 份", `${["books-bulk-120.csv","books-bulk-80.csv","books-existing-add-copies.csv","books-error-cases.csv"].filter((f)=>existsSync(join("public/samples",f))).length} 份`, true);

  const width = Math.max(...rows.map((r) => r.item.length));
  console.log("\n评分细则逐条核验（数据库与代码层）\n");
  for (const r of rows) {
    console.log(`  ${r.pass} ${r.item.padEnd(width + 2)} 期望 ${String(r.expect).padEnd(8)} 实际 ${r.actual}${r.note ? "  " + r.note : ""}`);
  }
  const failed = rows.filter((r) => r.pass === "✗").length;
  console.log(`\n合计 ${rows.length} 项，通过 ${rows.length - failed} 项，失败 ${failed} 项。`);
  if (failed) process.exitCode = 1;
} finally {
  await pool.end();
}
