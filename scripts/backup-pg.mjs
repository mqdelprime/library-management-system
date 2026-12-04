// 备份（PostgreSQL 版）：调用 pg_dump 生成 SQL 备份文件
// 运行：node scripts/backup-pg.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const backupDir = path.join(root, "backups");
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const dest = path.join(backupDir, `library-${stamp}.sql`);

const pgDump = "C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe";
execFileSync(pgDump, [
  "-h", "127.0.0.1", "-p", "5432", "-U", "postgres",
  "-d", "library_db", "-f", dest, "--no-owner", "--clean", "--if-exists",
], { env: { ...process.env, PGPASSWORD: "postgres" }, stdio: "pipe" });

console.log(`备份完成：${dest} (${(fs.statSync(dest).size / 1024).toFixed(0)} KB)`);
