import { Suspense } from "react";
import Link from "next/link";
import PortalShell from "@/components/PortalShell";
import BookForm from "@/components/BookForm";
import { createBook } from "../actions";

async function ErrorNotice({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>;
}

export default function NewBookPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/books" className="hover:text-[#c3a978]">图书管理</Link><span>/</span>
          <span className="text-white/65">新增图书</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">新增图书</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">带 * 的为必填项；可借册数默认等于馆藏册数</p>
        <Suspense fallback={null}>
          <ErrorNotice searchParams={searchParams} />
        </Suspense>
        <BookForm action={createBook} submitLabel="保存图书" />
      </div>
    </PortalShell>
  );
}
