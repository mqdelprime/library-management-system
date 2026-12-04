import { Suspense } from "react";
import Link from "next/link";
import PortalShell from "@/components/PortalShell";
import ReaderForm from "@/components/ReaderForm";
import { createReader } from "../actions";

async function ErrorNotice({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!error) return null;
  return <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>;
}

export default function NewReaderPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/readers" className="hover:text-[#c3a978]">读者管理</Link><span>/</span>
          <span className="text-white/65">新增读者</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">新增读者</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">学号即登录账号，后续可接批量生成</p>
        <Suspense fallback={null}><ErrorNotice searchParams={searchParams} /></Suspense>
        <ReaderForm action={createReader} submitLabel="保存读者" />
      </div>
    </PortalShell>
  );
}
