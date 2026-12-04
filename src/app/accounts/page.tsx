import { Suspense } from "react";
import Link from "next/link";
import { getAccounts } from "@/lib/queries";
import { INITIAL_PASSWORD } from "@/lib/account-service";
import PortalShell from "@/components/PortalShell";
import { generateAccounts, resetPassword } from "./actions";

type Props = { searchParams: Promise<{ done?: string; reset?: string; error?: string }> };

async function AccountTable({ searchParams }: Props) {
  const params = await searchParams;
  const rows = await getAccounts();

  return (
    <>
      {params.done && <p className="mb-5 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ {decodeURIComponent(params.done)}</p>}
      {params.reset && <p className="mb-5 rounded-sm bg-emerald-950/40 px-4 py-3 text-sm text-[#9FD4AE]">✓ 密码已重置为初始密码</p>}
      {params.error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {decodeURIComponent(params.error)}</p>}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          { label: "账号总数", value: rows.length },
          { label: "管理员", value: rows.filter((r) => r.role === "管理员").length },
          { label: "读者账号", value: rows.filter((r) => r.role === "读者").length },
        ].map((s) => (
          <div key={s.label} className="rounded-md border border-white/10 bg-[#121110] px-5 py-4">
            <div className="text-xs text-white/55">{s.label}</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[#c3a978]">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-md border border-white/10 bg-[#121110]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#c3a978]/40 bg-transparent text-[10px] tracking-[0.2em] text-[#c3a978]">
            <tr>
              <th className="px-4 py-3 font-medium">账号</th>
              <th className="px-4 py-3 font-medium">角色</th>
              <th className="px-4 py-3 font-medium">创建时间</th>
              <th className="px-4 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-[#0a0908]">
                <td className="px-4 py-3 font-mono text-[#c3a978]">{u.username}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs ${u.role === "管理员" ? "bg-amber-950/40 text-[#E8C77A]" : "bg-sky-950/40 text-[#9FC5E8]"}`}>{u.role}</span>
                </td>
                <td className="px-4 py-3 text-xs text-white/55">{u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 19).replace("T", " ") : "—"}</td>
                <td className="px-4 py-3 text-right">
                  {u.role === "读者" ? (
                    <form action={resetPassword} className="inline">
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className="text-[#c3a978] hover:underline">重置密码</button>
                    </form>
                  ) : <span className="text-white/30">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AccountsPage({ searchParams }: Props) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">账号管理</span>
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-medium tracking-[0.15em] text-[#c3a978]">账号管理</h1>
            <p className="mt-1 text-sm text-white/55">读者账号即学号，初始密码统一为 <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">{INITIAL_PASSWORD}</code></p>
          </div>
          <form action={generateAccounts}>
            <button type="submit" className="rounded-sm bg-[#c3a978] px-5 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">批量生成读者账号</button>
          </form>
        </div>
        <div className="mt-6">
          <Suspense fallback={<div className="text-sm text-white/45">正在读取账号数据…</div>}>
            <AccountTable searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="mt-6 text-xs text-white/45">密码以加盐哈希存储，不存明文 · 课程演示用 SHA-256，真实系统应使用 bcrypt/argon2</p>
      </div>
    </PortalShell>
  );
}
