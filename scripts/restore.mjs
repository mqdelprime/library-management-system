// 还原：从 backups/ 选取备份覆盖 data/library.db
// 运行：node scripts/restore.mjs <备份文件名>
// 例：node scripts/restore.mjs library-2026-12-03T10-00-00.db
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const backupDir = path.join(root, "backups");
const dbPath = path.join(root, "data", "library.db");
const name = process.argv[2];

if (!name) {
  const files = fs.readdirSync(backupDir).filter((f) => f.endsWith(".db")).sort();
  console.log("可用备份：");
  files.forEach((f) => console.log("  " + f));
  console.log("\n用法：node scripts/restore.mjs <备份文件名>");
  process.exit(0);
}

const src = path.join(backupDir, path.basename(name)); // basename 防路径穿越
if (!fs.existsSync(src)) {
  console.error(`备份不存在：${src}`);
  process.exit(1);
}
if (fs.existsSync(dbPath)) {
  const keep = `${dbPath}.before-restore-${Date.now()}`;
  fs.copyFileSync(dbPath, keep);
  console.log(`当前数据库已留存：${keep}`);
}
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.copyFileSync(src, dbPath);
console.log(`还原完成：${dbPath} <- ${src}`);
