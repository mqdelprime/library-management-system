// 备份：把 SQLite 数据库复制到 backups/ 目录，文件名带时间戳
// 运行：node scripts/backup.mjs
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dbPath = path.join(root, "data", "library.db");
const backupDir = path.join(root, "backups");
fs.mkdirSync(backupDir, { recursive: true });

// 用 SQLite 官方 backup API，保证备份时的一致性（比直接 cp 文件更安全）
// better-sqlite3 13.x 的 backup() 接收目标文件路径字符串
const src = new Database(dbPath, { readonly: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const destPath = path.join(backupDir, `library-${stamp}.db`);
await src.backup(destPath);
src.close();
console.log(`备份完成：${destPath} (${(fs.statSync(destPath).size / 1024).toFixed(0)} KB)`);
