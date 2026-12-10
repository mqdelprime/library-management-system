import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { books, bookCopies, borrowRecords, readers } from "@/lib/db/schema";
import PortalShell from "@/components/PortalShell";
import { createBackup, restoreBackup } from "./actions";

type BackupFile = { name: string; sizeKB: number; time: string };

// 只读：列出 backups/ 下的 .sql 文件，按时间倒序
async function getBackups(): Promise<BackupFile[]> {
  const dir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .map((f) => {
      const stat = fs.statSync(path.join(dir, f));
      return { name: f, sizeKB: Math.round(stat.size / 1024), time: stat.mtime.toLocaleString("zh-CN", { hour12: false }) };
    })
    .sort((a, b) => b.name.localeCompare(a.name));
}

async function getStats() {
  const [row] = await db.select({
    books: sql<number>`count(*)`,
  }).from(books);
  const [c] = await db.select({ n: sql<number>`count(*)` }).from(bookCopies);
  const [r] = await db.select({ n: sql<number>`count(*)` }).from(borrowRecords);
  const [rd] = await db.select({ n: sql<number>`count(*)` }).from(readers);
  return { books: row.books, copies: c.n, borrows: r.n, readers: rd.n };
}

export default async function BackupPage({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { error, done } = await searchParams;
  const [backups, stats] = await Promise.all([getBackups(), getStats()]);

  return (
    <PortalShell>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">备份与还原</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">备份与还原</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">把整个数据库导出成 SQL 文件；需要时用备份覆盖恢复，界面直接完成，无需敲命令</p>

        {error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {decodeURIComponent(error)}</p>}
        {done && <p className="mb-5 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ {decodeURIComponent(done)}</p>}

        <div className="rounded-md border border-white/10 bg-[#121110] p-7">
          <h2 className="text-sm font-medium text-[#c3a978]">当前数据库状态</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "书目", value: stats.books },
              { label: "单册", value: stats.copies },
              { label: "借阅流水", value: stats.borrows },
              { label: "读者", value: stats.readers },
            ].map((s) => (
              <div key={s.label} className="border border-white/10 px-4 py-3">
                <div className="font-display text-2xl tabular-nums text-[#f2ede3]">{s.value}</div>
                <div className="mt-1 text-[10px] tracking-[0.2em] text-white/45">{s.label}</div>
              </div>
            ))}
          </div>
          <form action={createBackup} className="mt-7 border-t border-white/5 pt-6">
            <button type="submit" className="rounded-sm bg-[#c3a978] px-6 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">
              立即备份
            </button>
            <span className="ml-4 text-xs text-white/45">调用 pg_dump 导出整个 library_db，生成带时间戳的 SQL 文件</span>
          </form>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-7">
          <h2 className="text-sm font-medium text-[#c3a978]">备份文件（{backups.length}）</h2>
          <p className="mt-2 text-xs text-white/45">还原会用备份覆盖当前整个数据库，操作前请确认不再需要现有数据</p>
          {backups.length === 0 ? (
            <p className="mt-6 text-sm text-white/45">还没有备份文件，先点上面的「立即备份」。</p>
          ) : (
            <div className="mt-5 divide-y divide-white/5">
              {backups.map((b) => (
                <div key={b.name} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-mono text-sm text-[#f2ede3]">{b.name}</p>
                    <p className="mt-1 text-xs text-white/45">{b.sizeKB} KB · 备份于 {b.time}</p>
                  </div>
                  <form action={restoreBackup} className="flex items-center gap-3">
                    <input type="hidden" name="name" value={b.name} />
                    <label className="flex items-center gap-2 text-xs text-white/65">
                      <input type="checkbox" name="confirm" value="yes" required className="accent-[#c3a978]" />
                      我确认要覆盖当前数据库
                    </label>
                    <button type="submit" className="rounded-sm border border-[#E08A7A] px-4 py-1.5 text-xs font-medium text-[#E08A7A] hover:bg-[#E08A7A] hover:text-[#111111]">
                      还原到此备份
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-7">
          <h2 className="text-sm font-medium text-[#c3a978]">说明</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-white/65">
            <li>备份调 <code className="font-mono text-xs text-[#d4bb8c]">pg_dump</code>，把整个库导成 SQL 文件，存在项目 <code className="font-mono text-xs text-[#d4bb8c]">backups/</code> 目录。</li>
            <li>还原调 <code className="font-mono text-xs text-[#d4bb8c]">psql -f</code> 执行备份文件，带 <code className="font-mono text-xs text-[#d4bb8c]">--clean</code>，先删表再重建，属于覆盖式还原。</li>
            <li>为防误触，必须勾选确认框才能还原。</li>
            <li>本页仅管理员可见；读者访问会被拦回检索页。</li>
          </ul>
        </div>
      </div>
    </PortalShell>
  );
}
