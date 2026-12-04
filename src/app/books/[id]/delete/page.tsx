import { Suspense } from "react";
import Link from "next/link";
import { getBookById } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import { deleteBook } from "../../actions";

async function DeleteConfirm({ id }: { id: string }) {
  const bookId = Number(id);
  const book = await getBookById(bookId);
  if (!book) {
    return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">图书不存在 <Link href="/books" className="text-[#c3a978] underline">返回列表</Link></p>;
  }
  return (
    <div className="rounded-md border border-white/10 bg-[#121110] p-8">
      <div className="text-4xl">⚠️</div>
      <h2 className="mt-4 text-lg font-semibold text-[#f2ede3]">确认删除这本图书？</h2>
      <p className="mt-2 text-sm text-white/65">书名：<span className="font-medium">{book.title}</span>　索书号：<span className="font-mono">{book.callNumber}</span></p>
      <p className="mt-1 text-xs text-white/45">删除后不可恢复（课程项目暂不做逻辑删除）</p>
      <div className="mt-7 flex gap-3">
        <form action={deleteBook}>
          <input type="hidden" name="id" value={bookId} />
          <button type="submit" className="rounded-sm bg-red-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-red-700">确认删除</button>
        </form>
        <Link href="/books" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">取消</Link>
      </div>
    </div>
  );
}

async function DeletePageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center gap-2 text-xs text-white/45">
        <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
        <Link href="/books" className="hover:text-[#c3a978]">图书管理</Link><span>/</span>
        <span className="text-white/65">删除图书</span>
      </div>
      <h1 className="mb-6 mt-4 text-xl font-medium tracking-[0.15em] text-[#c3a978]">删除图书</h1>
      <DeleteConfirm id={id} />
    </div>
  );
}

export default function DeleteBookPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PortalShell>
      <Suspense fallback={<div className="mx-auto max-w-4xl px-6 py-12 text-sm text-white/45">正在读取图书信息…</div>}>
        <DeletePageContent params={params} />
      </Suspense>
    </PortalShell>
  );
}
