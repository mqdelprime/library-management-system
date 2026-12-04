import { Suspense } from "react";
import Link from "next/link";
import { getBorrowRecords } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import { returnBook } from "./actions";

type Props = { searchParams: Promise<{ borrowed?: string; returned?: string; error?: string }> };

async function BorrowTable({ searchParams }: Props) {
  const params = await searchParams;
  const rows = await getBorrowRecords();

  const active = rows.filter((r) => r.status === "在借").length;
  const overdue = rows.filter((r) => r.overdue === 1).length;

  return (
    <>
      {params.borrowed && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 借书成功，库存与单册状态已由触发器同步</p>}
      {params.returned && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 还书成功，图书已恢复可借</p>}
      {params.error && <p className="mb-4 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {params.error}</p>}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          { label: "总记录", value: rows.length, color: "text-[#c3a978]" },
          { label: "当前在借", value: active, color: "text-[#9FC5E8]" },
          { label: "逾期未还", value: overdue, color: "text-[#E08A7A]" },
        ].map((s) => (
          <div key={s.label} className="rounded-md border border-white/10 bg-[#121110] px-5 py-4">
            <div className="text-xs text-white/55">{s.label}</div>
            <div className={`mt-1 text-2xl font-bold tabular-nums ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">读者</th>
              <th className="px-4 py-3 font-medium">图书 / 条码</th>
              <th className="px-4 py-3 font-medium">借出 / 应还</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[#0a0908]">
                <td className="px-4 py-3">
                  <div className="font-medium text-[#f2ede3]">{r.readerName}</div>
                  <div className="font-mono text-xs text-white/45">{r.readerNo}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="text-[#f2ede3]">{r.bookTitle}</div>
                  <div className="font-mono text-xs text-white/45">{r.barcode} {r.copyNumber}</div>
                </td>
                <td className="px-4 py-3 text-xs text-white/65">
                  <div>借 {r.borrowDate}</div>
                  <div className={r.overdue === 1 ? "text-[#E08A7A] font-medium" : ""}>还 {r.dueDate}</div>
                </td>
                <td className="px-4 py-3">
                  {r.overdue === 1 ? (
                    <span className="rounded-full bg-red-950/40 px-2.5 py-1 text-xs text-[#F0A396]">逾期</span>
                  ) : (
                    <span className={`rounded-full px-2.5 py-1 text-xs ${r.status === "在借" ? "bg-sky-950/40 text-[#9FC5E8]" : "bg-white/5 text-white/65"}`}>{r.status}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {r.status === "在借" ? (
                    <form action={returnBook} className="inline">
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="text-[#c3a978] hover:underline">归还</button>
                    </form>
                  ) : (
                    <span className="text-white/30">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-white/45">逾期由「应还日期 &lt; 今天」动态判断，不存数据库 · 借还使用事务 + 触发器保证一致性</p>
    </>
  );
}

export default function BorrowPage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">借阅管理</span>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-medium tracking-[0.15em] text-[#c3a978]">借阅管理</h1>
            <p className="mt-1 text-sm text-white/55">借书、归还与逾期查询</p>
          </div>
          <Link href="/borrow/new" className="rounded-sm bg-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">＋ 办理借书</Link>
        </div>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在读取借阅记录…</div>}>
            <BorrowTable searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PortalShell>
  );
}
