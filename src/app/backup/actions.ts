"use server";

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { revalidateLibrary } from "@/lib/revalidate";

// 纵深防御：middleware 之外，动作层再查一次角色
async function requireAdmin() {
  const user = await getSessionUser();
  if (user?.role !== "管理员") redirect("/catalog");
}

function fail(message: string): never {
  redirect(`/backup?error=${encodeURIComponent(message)}`);
}

// 备份：调用现成的 backup-pg.mjs（内部用 pg_dump 导出整个库）
export async function createBackup() {
  await requireAdmin();

  // 注意：redirect() 靠抛异常实现，绝不能放进 try，否则会被 catch 吞掉
  // 用变量拼接脚本名，避免构建工具对字符串字面量做模块解析（会产生无害但吵的警告）
  const scriptName = "backup" + "-pg.mjs";
  let output = "";
  try {
    output = execFileSync("node", [path.join(process.cwd(), "scripts", scriptName)], {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 60_000,
    }).trim();
  } catch (error) {
    console.error("备份失败", error);
    fail("备份失败，请确认 PostgreSQL 已启动、pg_dump 路径正确");
  }

  redirect(`/backup?done=${encodeURIComponent(output || "备份完成")}`);
}

// 还原：调用现成的 restore-pg.mjs（内部用 psql -f 覆盖整个库）
export async function restoreBackup(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const confirm = String(formData.get("confirm") ?? "");

  // 防误触：必须勾选确认框
  if (confirm !== "yes") fail("请先勾选「我确认要覆盖当前数据库」");
  // 防路径穿越：只接受 backups/ 下真实存在的 .sql 文件
  if (!name || !name.endsWith(".sql") || name.includes("/") || name.includes("\\")) {
    fail("请选择一个有效的备份文件");
  }
  const backupDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(path.join(backupDir, path.basename(name)))) fail("备份文件不存在");

  let output = "";
  try {
    const scriptName = "restore" + "-pg.mjs";
    output = execFileSync("node", [path.join(process.cwd(), "scripts", scriptName), path.basename(name)], {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 120_000,
    }).trim();
  } catch (error) {
    console.error("还原失败", error);
    fail("还原失败，请确认备份文件格式正确、数据库可连接");
  }

  // 还原后库内容变了，必须让所有缓存查询和静态壳失效
  revalidateLibrary();
  redirect(`/backup?done=${encodeURIComponent(output || "还原完成")}`);
}
