import { Suspense } from "react";
import Link from "next/link";
import { getBorrowFormData } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import { borrowBook } from "../actions";

async function BorrowForm({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { readerRows, copyRows } = await getBorrowFormData();

  return (
    <form action={borrowBook} className="rounded-md border border-white/10 bg-[#121110] p-7">
      {error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-[#e6e0d4]" htmlFor="readerId">借阅读者 *</label>
          <select id="readerId" name="readerId" required className="mt-1.5 w-full rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm outline-none focus:border-[#c3a978]">
            <option value="">请选择读者</option>
            {readerRows.map((r) => <option key={r.id} value={r.id}>{r.name}（{r.readerNo}）</option>)}
          </select>
          <p className="mt-1.5 text-xs text-white/45">仅显示状态正常的读者；超上限时系统会拒绝</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#e6e0d4]" htmlFor="copyId">借阅单册 *</label>
          <select id="copyId" name="copyId" required className="mt-1.5 w-full rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm outline-none focus:border-[#c3a978]">
            <option value="">请选择在架图书</option>
            {copyRows.map((c) => <option key={c.id} value={c.id}>{c.title} {c.copyNumber}（{c.barcode}）</option>)}
          </select>
          <p className="mt-1.5 text-xs text-white/45">逐册追踪：选择具体条码；应还日期为借出后 30 天</p>
        </div>
      </div>
      <div className="mt-7 flex gap-3 border-t border-white/5 pt-6">
        <button type="submit" className="rounded-sm bg-[#c3a978] px-6 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">确认借出</button>
        <Link href="/borrow" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">返回列表</Link>
      </div>
    </form>
  );
}

export default function NewBorrowPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/borrow" className="hover:text-[#c3a978]">借阅管理</Link><span>/</span>
          <span className="text-white/65">办理借书</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">办理借书</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">借书操作在事务中完成，库存与单册状态自动同步</p>
        <Suspense fallback={<div className="text-sm text-white/45">正在读取读者与在架图书…</div>}>
          <BorrowForm searchParams={searchParams} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
