import { Suspense } from "react";
import Link from "next/link";
import { getBookById } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import BookForm from "@/components/BookForm";
import { updateBook } from "../../actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

async function EditForm({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const bookId = Number(id);
  const book = await getBookById(bookId);
  if (!book) {
    return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">图书不存在 <Link href="/books" className="text-[#c3a978] underline">返回列表</Link></p>;
  }
  const action = updateBook.bind(null, bookId);
  return <BookForm action={action} error={error} submitLabel="保存修改" initial={{
    isbn: book.isbn, callNumber: book.callNumber, title: book.title, author: book.author,
    publisher: book.publisher, publishYear: book.publishYear, location: book.location,
    totalCopies: book.totalCopies, acquisitionDate: book.acquisitionDate, source: book.source, price: book.price,
  }} />;
}

export default async function EditBookPage({ params, searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/books" className="hover:text-[#c3a978]">图书管理</Link><span>/</span>
          <span className="text-white/65">编辑图书</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">编辑图书</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">修改后点击「保存修改」生效</p>
        <Suspense fallback={<div className="text-sm text-white/45">正在读取图书信息…</div>}>
          <EditForm params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
