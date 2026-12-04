import { Suspense } from "react";
import Link from "next/link";
import { getReaderById } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import { deleteReader } from "../../actions";

async function DeleteContent({ id }: { id: string }) {
  const r = await getReaderById(Number(id));
  if (!r) return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">读者不存在 <Link href="/readers" className="text-[#c3a978] underline">返回列表</Link></p>;
  return (
    <div className="rounded-md border border-white/10 bg-[#121110] p-8">
      <div className="text-4xl">⚠️</div>
      <h2 className="mt-4 text-lg font-semibold text-[#f2ede3]">确认删除这位读者？</h2>
      <p className="mt-2 text-sm text-white/65">{r.name}（{r.readerNo}）</p>
      <p className="mt-1 text-xs text-white/45">若有未归还图书则无法删除</p>
      <div className="mt-7 flex gap-3">
        <form action={deleteReader}>
          <input type="hidden" name="id" value={r.id} />
          <button type="submit" className="rounded-sm bg-red-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-red-700">确认删除</button>
        </form>
        <Link href="/readers" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">取消</Link>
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
        <Link href="/readers" className="hover:text-[#c3a978]">读者管理</Link><span>/</span>
        <span className="text-white/65">删除读者</span>
      </div>
      <h1 className="mb-6 mt-4 text-xl font-medium tracking-[0.15em] text-[#c3a978]">删除读者</h1>
      <DeleteContent id={id} />
    </div>
  );
}

export default function DeleteReaderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PortalShell>
      <Suspense fallback={<div className="mx-auto max-w-4xl px-6 py-12 text-sm text-white/45">正在读取读者信息…</div>}>
        <DeletePageContent params={params} />
      </Suspense>
    </PortalShell>
  );
}
