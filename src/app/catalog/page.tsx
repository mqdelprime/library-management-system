import { Suspense } from "react";
import Link from "next/link";
import { getBooks } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";

type Props = { searchParams: Promise<{ q?: string }> };

async function CatalogTable({ searchParams }: Props) {
  const { q } = await searchParams;
  const keyword = q?.trim() ?? "";
  const rows = await getBooks(keyword);

  return (
    <>
      <div className="overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">索书号</th>
              <th className="px-4 py-3 font-medium">书名</th>
              <th className="px-4 py-3 font-medium">作者</th>
              <th className="px-4 py-3 font-medium">可借 / 馆藏</th>
              <th className="px-4 py-3 font-medium">馆藏位置</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-[#0a0908]">
                <td className="px-4 py-3 font-mono text-xs text-[#c3a978]">{b.callNumber}</td>
                <td className="px-4 py-3 font-medium text-[#f2ede3]">{b.title}</td>
                <td className="px-4 py-3 text-white/65">{b.author ?? "—"}</td>
                <td className="px-4 py-3">
                  <span className={b.availableCopies > 0 ? "text-[#8FC7A0]" : "text-[#E08A7A]"}>
                    {b.availableCopies} / {b.totalCopies}
                  </span>
                </td>
                <td className="px-4 py-3 text-white/65">{b.location ?? "—"}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/books/${b.id}`} className="text-[#c3a978] hover:underline">查看详情</Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-white/45">没有找到匹配的图书</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-white/45">共 {rows.length} 种图书 · 点进详情页可查看馆藏位置与操作入口</p>
    </>
  );
}

export default function CatalogPage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">图书检索</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">图书检索</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">查询馆藏 → 查看详情 → 线上预约 → 到馆自助取书</p>

        <form action="/catalog" className="mt-6 flex max-w-lg gap-2">
          <input name="q" placeholder="书名 / 作者 / ISBN / 索书号" className="min-w-0 flex-1 rounded-sm border border-white/20 bg-[#121110] px-4 py-2.5 text-sm outline-none focus:border-[#c3a978]" />
          <button type="submit" className="rounded-sm border border-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#c3a978] hover:bg-[#c3a978] hover:text-[#111111]">检索</button>
        </form>

        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在检索馆藏…</div>}>
            <CatalogTable searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PortalShell>
  );
}
