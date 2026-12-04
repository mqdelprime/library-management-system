import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import PortalShell from "@/components/PortalShell";
import { getCurrentReader, getMyRecords } from "@/lib/reader-data";
import { getSessionUser } from "@/lib/session";
import ExpireOnVisit from "./ExpireOnVisit";
import { cancelMyReservation } from "./actions";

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

const fmt = (d: Date | string | null) =>
  d ? new Date(d).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false }) : "—";

async function MyReservations() {
  const user = await getSessionUser();
  if (user?.role === "管理员") redirect("/reserve/manage");

  const reader = await getCurrentReader();
  const records = await getMyRecords();
  const active = records.filter((r) => r.status === "预约").length;
  const overdue = records.filter((r) => r.status === "在借" && r.overdueDays > 0).length;

  if (!reader) {
    return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">当前账号没有绑定读者信息</p>;
  }

  return (
    <>
      <ExpireOnVisit />
      <div className="mb-5 rounded-md border border-white/10 bg-[#121110] px-6 py-5">
        <p className="text-xs tracking-[0.2em] text-white/45">当前读者</p>
        <p className="mt-2 text-sm font-medium text-[#f2ede3]">{reader.name} <span className="ml-2 font-mono text-xs text-white/45">{reader.readerNo}</span></p>
        <p className="mt-1 text-xs text-white/55">
          预约中 {active} 条 · 逾期在借 {overdue} 条 · 共 {records.length} 条借阅/预约记录
        </p>
      </div>

      <div className="overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">图书</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">保留至 / 借还日期</th>
              <th className="px-4 py-3 font-medium">取书位置</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {records.map((r) => {
              const expired = r.status === "预约" && r.reservedUntil && new Date(r.reservedUntil) < new Date();
              const isOverdue = r.status === "在借" && r.overdueDays > 0;
              return (
                <tr key={r.id} className="hover:bg-[#0a0908]">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#f2ede3]">{r.title}</div>
                    <div className="mt-0.5 font-mono text-xs text-white/45">{r.callNumber} · {r.barcode}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs ${
                      expired ? "bg-amber-950/40 text-[#E8C77A]"
                      : isOverdue ? "bg-red-950/40 text-[#F0A396]"
                      : r.status === "预约" ? "bg-sky-950/40 text-[#9FC5E8]"
                      : r.status === "在借" ? "bg-emerald-950/40 text-[#9FD4AE]"
                      : "bg-white/5 text-white/65"
                    }`}>
                      {expired ? "已过期待释放" : isOverdue ? `逾期 ${r.overdueDays} 天` : r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-white/65">
                    {r.reservedUntil ? <span className={expired ? "text-[#E8C77A]" : ""}>保留至 {fmt(r.reservedUntil)}</span> : (
                      <>
                        {r.borrowDate ? `借 ${fmt(r.borrowDate)}` : "—"}<br />
                        {r.dueDate ? <span className={isOverdue ? "text-[#F0A396]" : ""}>应还 {fmt(r.dueDate)}</span> : ""}
                        {isOverdue ? <span className="ml-2 text-[#F0A396]">逾期 {r.overdueDays} 天</span> : null}
                        {r.returnDate ? ` · 已还 ${fmt(r.returnDate)}` : ""}
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-white/55">{r.location ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    {r.status === "预约" ? (
                      <form action={cancelMyReservation} className="inline">
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="text-[#E08A7A] hover:underline">取消</button>
                      </form>
                    ) : (
                      <span className="text-white/30">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {records.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-white/45">还没有预约或借阅记录，去检索图书吧</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-5 text-xs leading-6 text-white/45">
        预约保留 48 小时，过期自动释放。到馆后按「取书位置」找到图书，在自助借还机扫码即可完成出库，预约记录会自动转为在借。
      </p>
    </>
  );
}

export default function ReservePage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">我的预约</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">我的预约</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">只显示你自己的预约与借阅记录，含保留截止时间</p>
        <Suspense fallback={null}><Notice searchParams={searchParams} /></Suspense>
        <Suspense fallback={<div className="text-sm text-white/45">正在读取你的预约…</div>}>
          <MyReservations />
        </Suspense>
      </div>
    </PortalShell>
  );
}
