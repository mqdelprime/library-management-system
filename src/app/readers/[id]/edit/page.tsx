import { Suspense } from "react";
import Link from "next/link";
import { getReaderById } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";
import ReaderForm from "@/components/ReaderForm";
import { updateReader } from "../../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

async function EditContent({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const r = await getReaderById(Number(id));
  if (!r) return <p className="rounded-md bg-[#121110] p-8 text-center text-sm text-white/55">读者不存在 <Link href="/readers" className="text-[#c3a978] underline">返回列表</Link></p>;
  return <ReaderForm action={updateReader.bind(null, r.id)} error={error} submitLabel="保存修改" initial={{
    readerNo: r.readerNo, name: r.name, cardUid: r.cardUid, phone: r.phone,
    email: r.email, readerType: r.readerType, maxBorrowLimit: r.maxBorrowLimit, status: r.status,
  }} />;
}

export default function EditReaderPage({ params, searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span>
          <Link href="/readers" className="hover:text-[#c3a978]">读者管理</Link><span>/</span>
          <span className="text-white/65">编辑读者</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">编辑读者</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">修改后点击「保存修改」生效</p>
        <Suspense fallback={<div className="text-sm text-white/45">正在读取读者信息…</div>}>
          <EditContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </PortalShell>
  );
}
