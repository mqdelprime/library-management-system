import { Suspense } from "react";
import Link from "next/link";
import { getStats } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";

type HotBook = { id: number; title: string; call_number: string; borrow_count: number; category_name: string | null };
type CategoryStat = { name: string; clc_code: string; title_count: number; total_copies: number; available_copies: number; total_borrows: number };
type ActiveReader = { name: string; reader_no: string; reader_type: string; borrow_times: number; active_now: number };
type Overdue = { reader_name: string; title: string; barcode: string; overdue_days: number };

async function StatsContent() {
  const data = await getStats();
  const hot = data.hot as HotBook[];
  const categories = data.categories as CategoryStat[];
  const readers = data.activeReaders as ActiveReader[];
  const overdue = data.overdue as Overdue[];
  const maxBorrow = Math.max(...hot.map((h) => h.borrow_count), 1);
  const maxTitles = Math.max(...categories.map((c) => c.title_count), 1);

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 热点图书 */}
        <section className="rounded-md border border-white/10 bg-[#121110] p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold text-[#c3a978]">热点图书 TOP 8</h2>
            <span className="text-[10px] tracking-wider text-white/45">v_hot_books</span>
          </div>
          <div className="mt-5 max-h-[292px] space-y-4 overflow-y-auto pr-2">
            {hot.map((h, i) => (
              <div key={h.id}>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={`w-5 text-center text-xs font-bold ${i < 3 ? "text-[#c3a978]" : "text-white/45"}`}>{i + 1}</span>
                    <span className="truncate text-[#e6e0d4]">{h.title}</span>
                  </span>
                  <span className="ml-3 shrink-0 tabular-nums text-xs text-white/55">{h.borrow_count} 次</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-[#c3a978]" style={{ width: `${(h.borrow_count / maxBorrow) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 分类藏书占比 */}
        <section className="rounded-md border border-white/10 bg-[#121110] p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold text-[#c3a978]">分类藏书结构</h2>
            <span className="text-[10px] tracking-wider text-white/45">v_category_stats</span>
          </div>
          <div className="mt-5 max-h-[292px] space-y-4 overflow-y-auto pr-2">
            {categories.map((c) => (
              <div key={c.clc_code}>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#e6e0d4]"><span className="mr-2 font-mono text-xs text-[#c3a978]">{c.clc_code}</span>{c.name}</span>
                  <span className="tabular-nums text-xs text-white/55">{c.title_count} 种 / {c.total_copies} 册</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-[#c3a978]" style={{ width: `${(c.title_count / maxTitles) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 活跃读者 */}
        <section className="rounded-md border border-white/10 bg-[#121110] p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold text-[#c3a978]">活跃读者</h2>
            <span className="text-[10px] tracking-wider text-white/45">v_reader_active</span>
          </div>
          <div className="mt-4 max-h-[290px] overflow-y-auto pr-1">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 border-b border-white/10 bg-[#121110] text-xs text-white/55">
              <tr><th className="pb-2 font-medium">读者</th><th className="pb-2 font-medium">类型</th><th className="pb-2 text-right font-medium">累计借阅</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {readers.map((r) => (
                <tr key={r.reader_no}>
                  <td className="py-2.5 text-[#e6e0d4]">{r.name}<span className="ml-2 font-mono text-xs text-white/45">{r.reader_no}</span></td>
                  <td className="py-2.5 text-white/55">{r.reader_type}</td>
                  <td className="py-2.5 text-right tabular-nums font-medium text-[#c3a978]">{r.borrow_times}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>

        {/* 逾期清单 */}
        <section className="rounded-md border border-white/10 bg-[#121110] p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold text-[#c3a978]">逾期未还</h2>
            <span className="text-[10px] tracking-wider text-white/45">v_overdue</span>
          </div>
          {overdue.length === 0 ? (
            <p className="mt-6 text-center text-sm text-white/45">暂无逾期图书</p>
          ) : (
            <div className="mt-4 max-h-[290px] space-y-3 overflow-y-auto pr-2">
              {overdue.map((o) => (
                <div key={o.title} className="flex items-center justify-between rounded-sm border border-red-950/40 bg-red-950/30 px-4 py-3">
                  <div>
                    <div className="text-sm font-medium text-[#f2ede3]">{o.title}</div>
                    <div className="text-xs text-white/55">{o.reader_name} · 条码 {o.barcode}</div>
                  </div>
                  <span className="rounded-full bg-red-950/50 px-2.5 py-1 text-xs font-medium text-[#F0A396]">逾期 {o.overdue_days} 天</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <p className="mt-6 text-xs text-white/45">
        本页四个板块均由 PostgreSQL 视图驱动，使用 JOIN、GROUP BY、COUNT、SUM、CASE 等 SQL 特性 · 借阅动态判断，不存冗余状态
      </p>
    </>
  );
}

export default function StatsPage() {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">统计报表</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">统计报表</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">馆藏热点、分类结构、读者活跃度与逾期情况</p>
        <Suspense fallback={<div className="text-sm text-white/45">正在生成统计报表…</div>}>
          <StatsContent />
        </Suspense>
      </div>
    </PortalShell>
  );
}
