import { Suspense } from "react";
import Link from "next/link";
import { getBookById } from "@/lib/queries";
import { getSessionUser } from "@/lib/session";
import PortalShell from "@/components/PortalShell";
import { reserveFromDetail } from "../actions";

type Props = { params: Promise<{ id: string }> };

async function BookDetail({ params }: Props) {
  const { id } = await params;
  const book = await getBookById(Number(id));
  if (!book) {
    return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">图书不存在 <Link href="/catalog" className="text-[#c3a978] underline">返回检索</Link></p>;
  }

  const user = await getSessionUser();
  const isAdmin = user?.role === "管理员";
  const canReserve = !isAdmin && book.availableCopies > 0;
  const info = [
    ["索书号", book.callNumber],
    ["作者", book.author ?? "—"],
    ["出版社", book.publisher ?? "—"],
    ["出版年份", book.publishYear ? String(book.publishYear) : "—"],
    ["ISBN", book.isbn],
    ["馆藏位置", book.location ?? "—"],
    ["价格", book.price ? `¥${Number(book.price).toFixed(2)}` : "—"],
  ];

  return (
    <div className="rounded-md border border-white/10 bg-[#121110]">
      <div className="border-b border-white/5 px-8 py-7">
        <p className="text-[11px] tracking-[0.3em] text-[#c3a978]">BOOK DETAIL</p>
        <h2 className="mt-3 text-2xl font-light tracking-[0.12em] text-[#c3a978]">{book.title}</h2>
        <p className="mt-3 text-sm text-white/55">索书号 {book.callNumber} · {book.publisher ?? "—"}</p>
      </div>

      <div className="grid gap-8 px-8 py-8 md:grid-cols-2">
        <dl className="divide-y divide-white/5">
          {info.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-white/45">{label}</dt>
              <dd className="text-right font-medium text-[#e6e0d4]">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="rounded-sm bg-[#0a0908] p-6">
          <p className="text-xs tracking-[0.2em] text-white/45">馆藏状态</p>
          <div className="mt-4 flex items-baseline gap-3">
            <span className={`text-3xl font-light tabular-nums ${canReserve ? "text-[#8FC7A0]" : "text-[#E08A7A]"}`}>{book.availableCopies}</span>
            <span className="text-sm text-white/55">/ {book.totalCopies} 册可借</span>
          </div>
          <div className="mt-6 border-t border-white/10 pt-6">
            <p className="text-sm font-medium text-[#e6e0d4]">{isAdmin ? "管理提示" : "取书方式"}</p>
            {isAdmin ? (
              <ol className="mt-3 space-y-2 text-xs leading-5 text-white/55">
                <li>1. 管理员无需预约，此页仅用于查看书目信息</li>
                <li>2. 人工借书请到「借阅办理」选择单册</li>
                <li>3. 预约处理请到「预约管理」取消或确认取书</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-xs leading-5 text-white/55">
                <li>1. 点击下方「发起预约」，预约保留 48 小时</li>
                <li>2. 按上方馆藏位置找到图书</li>
                <li>3. 在自助借还机扫码，预约自动转为在借</li>
              </ol>
            )}
          </div>
          {isAdmin ? (
            <div className="mt-7 flex gap-3">
              <Link href="/borrow/new" className="gold-action flex-1 py-3 text-xs tracking-[0.2em]">办理借书</Link>
              <Link href={`/books/${book.id}/edit`} className="gold-action flex-1 py-3 text-xs tracking-[0.2em]">编辑图书</Link>
            </div>
          ) : canReserve ? (
            <form action={reserveFromDetail} className="mt-7">
              <input type="hidden" name="bookId" value={book.id} />
              <button type="submit" className="w-full bg-[#c3a978] py-3 text-xs tracking-[0.3em] text-[#111111] transition-colors hover:bg-[#d4bb8c]">
                发起预约
              </button>
            </form>
          ) : (
            <p className="mt-7 rounded-sm bg-red-950/40 px-4 py-3 text-center text-xs text-[#F0A396]">当前无可借单册，暂不能预约</p>
          )}
          {!isAdmin && <p className="mt-4 text-center text-[11px] leading-5 text-white/45">也可联系管理人员线下找书，取书后同样在自助机扫码借出</p>}
        </div>
      </div>
    </div>
  );
}

export default function BookDetailPage({ params }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/catalog" className="hover:text-[#c3a978]">图书检索</Link><span>/</span>
          <span className="text-white/65">图书详情</span>
        </div>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在读取图书详情…</div>}>
            <BookDetail params={params} />
          </Suspense>
        </div>
      </div>
    </PortalShell>
  );
}
