import { Suspense } from "react";
import Link from "next/link";
import { getBooksPage, getCategories } from "@/lib/queries";
import PortalShell from "@/components/PortalShell";

const PAGE_SIZE = 20;

type Props = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    page?: string;
    created?: string;
    updated?: string;
    deleted?: string;
  }>;
};

async function BookTable({ searchParams }: Props) {
  const params = await searchParams;
  const keyword = params.q?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const requestedPage = Math.max(1, Number(params.page) || 1);
  const [pageData, categoryOptions] = await Promise.all([
    getBooksPage(keyword, category, requestedPage, PAGE_SIZE),
    getCategories(),
  ]);
  const { rows, total, page, totalPages } = pageData;
  const categoryMap = new Map(categoryOptions.map((c) => [c.id, c.name]));
  const pageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (keyword) sp.set("q", keyword);
    if (category) sp.set("category", category);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return `/books${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      {params.created && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 图书已添加</p>}
      {params.updated && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 修改已保存</p>}
      {params.deleted && <p className="mb-4 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 图书已删除</p>}

      <form action="/books" className="mt-6 flex max-w-3xl flex-wrap gap-2">
        <input
          name="q"
          defaultValue={keyword}
          placeholder="书名 / 作者 / ISBN / 索书号"
          className="min-w-0 flex-1 rounded-sm border border-white/20 bg-[#121110] px-4 py-2.5 text-sm outline-none focus:border-[#c3a978]"
        />
        <select
          name="category"
          defaultValue={category}
          className="rounded-sm border border-white/20 bg-[#121110] px-4 py-2.5 text-sm text-[#e6e0d4] outline-none focus:border-[#c3a978]"
        >
          <option value="">全部分类</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>{c.clcCode} · {c.name}</option>
          ))}
        </select>
        <button type="submit" className="rounded-sm border border-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#c3a978] hover:bg-[#c3a978] hover:text-[#111111]">
          筛选
        </button>
      </form>

      <div className="mt-6 overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">索书号</th>
              <th className="px-4 py-3 font-medium">书名</th>
              <th className="px-4 py-3 font-medium">作者</th>
              <th className="px-4 py-3 font-medium">分类</th>
              <th className="px-4 py-3 font-medium">可借/馆藏</th>
              <th className="px-4 py-3 font-medium">位置</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((b) => (
              <tr key={b.id} className="hover:bg-[#0a0908]">
                <td className="px-4 py-3 font-mono text-xs text-[#c3a978]">{b.callNumber}</td>
                <td className="px-4 py-3 font-medium text-[#f2ede3]">{b.title}</td>
                <td className="px-4 py-3 text-white/65">{b.author ?? "—"}</td>
                <td className="px-4 py-3 text-white/65">{b.categoryId ? categoryMap.get(b.categoryId) ?? "—" : "—"}</td>
                <td className="px-4 py-3">
                  <span className={b.availableCopies > 0 ? "text-[#8FC7A0]" : "text-[#E08A7A]"}>
                    {b.availableCopies} / {b.totalCopies}
                  </span>
                </td>
                <td className="px-4 py-3 text-white/65">{b.location ?? "—"}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/books/${b.id}/edit`} className="text-[#c3a978] hover:underline">编辑</Link>
                  <span className="mx-2 text-white/30">|</span>
                  <Link href={`/books/${b.id}/delete`} className="text-[#E08A7A] hover:underline">删除</Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-white/45">没有找到匹配的图书</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-white/45">
          共 {total} 条记录 · 每页 {PAGE_SIZE} 条 · 第 {page} / {totalPages} 页
        </p>
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-sm border border-white/20 px-3 py-1.5 text-xs text-white/65 hover:bg-[#0a0908]">
              上一页
            </Link>
          ) : (
            <span className="rounded-sm border border-white/10 px-3 py-1.5 text-xs text-white/25">上一页</span>
          )}
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            const start = Math.max(1, Math.min(page - 3, totalPages - 6));
            const p = start + i;
            return (
              <Link
                key={p}
                href={pageHref(p)}
                className={`rounded-sm border px-3 py-1.5 text-xs ${
                  p === page
                    ? "border-[#c3a978] bg-[#c3a978] font-medium text-[#111111]"
                    : "border-white/20 text-white/65 hover:bg-[#0a0908]"
                }`}
              >
                {p}
              </Link>
            );
          })}
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className="rounded-sm border border-white/20 px-3 py-1.5 text-xs text-white/65 hover:bg-[#0a0908]">
              下一页
            </Link>
          ) : (
            <span className="rounded-sm border border-white/10 px-3 py-1.5 text-xs text-white/25">下一页</span>
          )}
        </div>
      </div>
    </>
  );
}

export default function BooksPage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">图书管理</span>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-medium tracking-[0.15em] text-[#c3a978]">图书管理</h1>
            <p className="mt-1 text-sm text-white/55">检索、新增、编辑与删除馆藏图书</p>
          </div>
          <Link href="/books/new" className="bg-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-[#d4bb8c]">
            ＋ 新增图书
          </Link>
        </div>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在读取图书数据…</div>}>
            <BookTable searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </PortalShell>
  );
}
