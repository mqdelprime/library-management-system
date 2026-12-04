import { Suspense } from "react";
import Link from "next/link";
import { getReaders } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";

type Props = { searchParams: Promise<{ q?: string; created?: string; updated?: string; deleted?: string; error?: string }> };

async function ReaderTable({ searchParams }: Props) {
  const params = await searchParams;
  const keyword = params.q?.trim() ?? "";
  const rows = await getReaders(keyword);

  return (
    <>
      {params.created && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 读者已添加</p>}
      {params.updated && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 修改已保存</p>}
      {params.deleted && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 读者已删除</p>}
      {params.error && <p className="mb-4 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {params.error}</p>}

      <div className="overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">学号 / 编号</th>
              <th className="px-4 py-3 font-medium">姓名</th>
              <th className="px-4 py-3 font-medium">类型</th>
              <th className="px-4 py-3 font-medium">可借上限</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[#0a0908]">
                <td className="px-4 py-3 font-mono text-xs text-[#c3a978]">{r.readerNo}</td>
                <td className="px-4 py-3 font-medium text-[#f2ede3]">{r.name}</td>
                <td className="px-4 py-3 text-white/65">{r.readerType}</td>
                <td className="px-4 py-3 tabular-nums text-white/65">{r.maxBorrowLimit}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${r.status === "正常" ? "bg-emerald-950/40 text-[#9FD4AE]" : "bg-red-950/40 text-[#F0A396]"}`}>{r.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/readers/${r.id}/edit`} className="text-[#c3a978] hover:underline">编辑</Link>
                  <span className="mx-2 text-white/30">|</span>
                  <Link href={`/readers/${r.id}/delete`} className="text-[#E08A7A] hover:underline">删除</Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-white/45">没有找到匹配的读者</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-white/45">共 {rows.length} 位读者 · 账号即学号，初始密码统一</p>
    </>
  );
}

export default function ReadersPage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">读者管理</span>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-medium tracking-[0.15em] text-[#c3a978]">读者管理</h1>
            <p className="mt-1 text-sm text-white/55">读者信息与借阅权限管理</p>
          </div>
          <Link href="/readers/new" className="rounded-sm bg-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">＋ 新增读者</Link>
        </div>
        <form action="/readers" className="mt-6 flex max-w-lg gap-2">
          <input name="q" placeholder="学号 / 姓名" className="min-w-0 flex-1 rounded-sm border border-white/20 bg-[#121110] px-4 py-2.5 text-sm outline-none focus:border-[#c3a978]" />
          <button type="submit" className="rounded-sm border border-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#c3a978] hover:bg-[#c3a978] hover:text-[#111111]">检索</button>
        </form>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在读取读者数据…</div>}>
            <ReaderTable searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PortalShell>
  );
}
