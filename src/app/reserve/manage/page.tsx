import { Suspense } from "react";
import Link from "next/link";
import { getReserveData } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import ExpireOnVisit from "../ExpireOnVisit";
import { cancelReserve, fulfillReserve, reserveBook, runExpireCheck } from "./actions";

type Props = { searchParams: Promise<{ ok?: string; error?: string; expire?: string }> };

async function Notice({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <>
      {params.ok && <p className="mb-5 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ {decodeURIComponent(params.ok)}</p>}
      {params.error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {decodeURIComponent(params.error)}</p>}
      {params.expire && <p className="mb-5 rounded-sm bg-sky-950/40 px-4 py-3 text-sm text-[#9FC5E8]">⏰ {decodeURIComponent(params.expire)}</p>}
    </>
  );
}

async function ManageContent() {
  const { readerRows, bookRows, records } = await getReserveData();

  return (
    <>
      <ExpireOnVisit />
      <form action={reserveBook} className="rounded-md border border-white/10 bg-[#121110] p-6">
        <h2 className="font-semibold text-[#c3a978]">管理员发起预约</h2>
        <p className="mt-1 text-xs text-white/55">用于帮助读者线下找书时锁定单册；读者到馆后仍走自助机扫码出库</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <select name="readerId" required className="rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm">
            <option value="">选择读者</option>
            {readerRows.map((r) => <option key={r.id} value={r.id}>{r.name}（{r.readerNo}）</option>)}
          </select>
          <select name="bookId" required className="rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm">
            <option value="">选择图书</option>
            {bookRows.map((b) => <option key={b.id} value={b.id}>{b.title}（可借 {b.availableCopies}）</option>)}
          </select>
          <button type="submit" className="rounded-sm bg-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">确认预约</button>
        </div>
      </form>

      <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-[#c3a978]">当前预约（{records.length}）</h2>
          <form action={runExpireCheck}>
            <button type="submit" className="rounded-sm border border-[#c3a978] px-4 py-2 text-xs font-medium text-[#c3a978] hover:bg-[#c3a978] hover:text-[#111111]">⏰ 立即检查过期</button>
          </form>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-white/55">
              <tr>
                <th className="pb-2 font-medium">读者</th>
                <th className="pb-2 font-medium">图书 / 条码</th>
                <th className="pb-2 font-medium">保留至</th>
                <th className="pb-2 font-medium">取书位置</th>
                <th className="pb-2 text-right font-medium">状态管理</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {records.map((r) => {
                return (
                  <tr key={r.id}>
                    <td className="py-3">{r.readerName}<div className="font-mono text-xs text-white/45">{r.readerNo}</div></td>
                    <td className="py-3">{r.bookTitle}<div className="font-mono text-xs text-white/45">{r.barcode}</div></td>
                    <td className={`py-3 text-xs ${r.expired ? "text-[#E8C77A]" : "text-white/55"}`}>{r.reservedUntil ? new Date(r.reservedUntil).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false }) : "—"}{r.expired ? "（已过期）" : ""}</td>
                    <td className="py-3 text-xs text-white/55">{r.location ?? "—"}</td>
                    <td className="py-3 text-right">
                      <form action={fulfillReserve} className="inline">
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-[#c3a978] hover:underline">确认取书</button>
                      </form>
                      <span className="mx-2 text-white/30">|</span>
                      <form action={cancelReserve} className="inline">
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-[#E08A7A] hover:underline">取消</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {records.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-white/45">暂无预约</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-6 text-xs leading-6 text-white/45">
        状态流转：预约 →（自助机扫码 / 管理员确认取书）→ 在借 →（还书）→ 已还；预约也可取消或过期释放。管理员手动确认用于自助机故障等意外情况。
      </p>
    </>
  );
}

export default function ManageReservePage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">预约管理</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">预约管理</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">管理员视图 · 查看全部预约并手动推进状态</p>
        <Suspense fallback={null}><Notice searchParams={searchParams} /></Suspense>
        <Suspense fallback={<div className="text-sm text-white/45">正在读取预约数据…</div>}>
          <ManageContent />
        </Suspense>
      </div>
    </PortalShell>
  );
}
