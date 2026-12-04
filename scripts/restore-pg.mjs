// 还原（PostgreSQL 版）：从 backups/ 选取 .sql 备份覆盖 library_db
// 运行：node scripts/restore-pg.mjs [备份文件名]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const backupDir = path.join(root, "backups");
const name = process.argv[2];

if (!name) {
  const files = fs.readdirSync(backupDir).filter((f) => f.endsWith(".sql")).sort();
  console.log("可用备份：");
  files.forEach((f) => console.log("  " + f));
  console.log("\n用法：node scripts/restore-pg.mjs <备份文件名>");
  process.exit(0);
}

const src = path.join(backupDir, path.basename(name));
if (!fs.existsSync(src)) { console.error(`备份不存在：${src}`); process.exit(1); }

const psql = "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe";
execFileSync(psql, [
  "-h", "127.0.0.1", "-p", "5432", "-U", "postgres",
  "-d", "library_db", "-v", "ON_ERROR_STOP=1", "-f", src,
], { env: { ...process.env, PGPASSWORD: "postgres" }, stdio: "pipe" });

console.log(`还原完成：library_db <- ${src}`);
