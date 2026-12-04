import { Suspense } from "react";
import Link from "next/link";
import PortalShell from "@/components/PortalShell";
import { importBooks } from "./actions";

async function Notice({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  const { error, done } = await searchParams;
  if (error) return <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>;
  if (done) return <p className="mb-5 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ {decodeURIComponent(done)}</p>;
  return null;
}

export default function ImportPage({ searchParams }: { searchParams: Promise<{ error?: string; done?: string }> }) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">新书入库</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">新书入库</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">上传书商采购清单（CSV），批量建立书目与单册</p>

        <Suspense fallback={null}><Notice searchParams={searchParams} /></Suspense>

        <div className="rounded-md border border-white/10 bg-[#121110] p-7">
          <form action={importBooks} encType="multipart/form-data">
            <label className="block text-sm font-medium text-[#e6e0d4]" htmlFor="file">选择 CSV 文件</label>
            <input
              id="file" name="file" type="file" accept=".csv,text/csv" required
              className="mt-2 block w-full text-sm text-white/65 file:mr-4 file:rounded-sm file:border-0 file:bg-[#c3a978] file:px-5 file:py-2.5 file:text-sm file:font-medium file:text-[#111111] hover:file:bg-[#d4bb8c]"
            />
            <div className="mt-7 flex gap-3 border-t border-white/5 pt-6">
              <button type="submit" className="rounded-sm bg-[#c3a978] px-6 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">开始导入</button>
              <Link href="/books" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">返回图书列表</Link>
            </div>
          </form>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-7">
          <h2 className="font-semibold text-[#c3a978]">CSV 格式说明</h2>
          <p className="mt-2 text-sm text-white/65">
            必需列：<code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">isbn</code>、
            <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">call_number</code>、
            <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">title</code>、
            <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">total_copies</code>。
            可选列：author、publisher、publish_year、category_code、location、price、source、acquisition_date。
          </p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-white/65">
            <li>按 ISBN 查重：已存在则只增加复本，不重复建书目</li>
            <li>条码自动生成（TS + 年份 + 6 位序号），无需在 CSV 中提供</li>
            <li>校验失败的行会跳过并提示行号，其余行正常导入</li>
            <li>全部操作在事务内完成，不会出现「书目有 3 册但单册只有 1 条」的不一致</li>
            <li className="text-[#E8C77A]">字段值里不要出现英文逗号，导入器按逗号分列；请用中文标点</li>
          </ul>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-7">
          <h2 className="font-semibold text-[#c3a978]">测试数据下载</h2>
          <p className="mt-2 text-sm text-white/55">直接下载后选择上传，即可演示导入与查重</p>
          <div className="mt-5 divide-y divide-white/5">
            {[
              { href: "/samples/books-bulk-120.csv", name: "大批新书 · 120 行", desc: "全部是新 ISBN，导入后新增 120 种书目" },
              { href: "/samples/books-bulk-80.csv", name: "追加新书 · 80 行", desc: "与上一份不冲突，可连续导入验证分批入库" },
              { href: "/samples/books-existing-add-copies.csv", name: "已有 ISBN 加复本 · 12 行", desc: "命中库中现有书目，只增加单册不建新书目" },
              { href: "/samples/books-error-cases.csv", name: "异常用例 · 12 行", desc: "4 行故意无效会被跳过；其余 8 行正常导入" },
              { href: "/samples/books-template.csv", name: "基础模板 · 5 行", desc: "最小可运行样例，适合快速演示" },
            ].map((f) => (
              <div key={f.href} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-[#f2ede3]">{f.name}</p>
                  <p className="mt-0.5 text-xs text-white/55">{f.desc}</p>
                </div>
                <a href={f.href} download className="rounded-sm border border-[#c3a978] px-4 py-1.5 text-xs font-medium text-[#c3a978] transition-colors hover:bg-[#c3a978] hover:text-[#111111]">
                  ↓ 下载
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
