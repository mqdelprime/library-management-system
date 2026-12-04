import Image from "next/image";
import { Suspense } from "react";
import Link from "next/link";
import { login } from "./actions";

async function LoginForm({ searchParams }: { searchParams: Promise<{ error?: string; from?: string }> }) {
  const { error, from } = await searchParams;
  const input = "mt-3 w-full border-0 border-b border-white/20 bg-transparent px-0 py-3 text-sm tracking-wider text-[#f2ede3] outline-none transition-colors placeholder:text-white/30 focus:border-[#c3a978]";
  return (
    <div className="w-full max-w-[420px] py-14 md:border-l md:border-[#c3a978]/20 md:pl-14">
      <p className="text-[10px] tracking-[0.5em] text-[#c3a978]">LIBRARY</p>
      <h2 className="font-display mt-5 text-4xl tracking-[0.2em] text-[#f2ede3]">登录</h2>
      <div className="mt-6 h-px w-14 bg-[#c3a978]" />
      {error && <p className="mt-6 border-l-2 border-[#c3a978] bg-white/5 px-4 py-2.5 text-xs text-[#f2ede3]">✕ {decodeURIComponent(error)}</p>}
      <form action={login} className="mt-10 space-y-8">
        <input type="hidden" name="from" value={from ?? ""} />
        <div>
          <label className="block text-[10px] tracking-[0.35em] text-white/45" htmlFor="username">账号 ACCOUNT</label>
          <input id="username" name="username" required placeholder="管理员 admin / 读者学号" className={input} />
        </div>
        <div>
          <label className="block text-[10px] tracking-[0.35em] text-white/45" htmlFor="password">密码 PASSWORD</label>
          <input id="password" name="password" type="password" required placeholder="请输入密码" className={input} />
        </div>
        <button type="submit" className="gold-action mt-2 w-full py-3.5 text-[11px] tracking-[0.5em]">登 录</button>
      </form>
      <div className="mt-10 border-t border-white/10 pt-6 text-xs leading-7 text-white/40">
        <p className="text-[10px] tracking-[0.3em]">演示账号</p>
        <p className="mt-2">管理员　<code className="font-mono text-white/60">admin / admin123</code></p>
        <p>读者　　<code className="font-mono text-white/60">2024010001 / 123456</code></p>
      </div>
      <p className="mt-8"><Link href="/" className="text-[11px] tracking-[0.25em] text-white/40 transition-colors hover:text-[#c3a978]">← 返回首页</Link></p>
    </div>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; from?: string }> }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Image src="/images/banner-square-v2.webp" alt="图书馆" fill priority sizes="100vw" className="object-cover object-right" />
      <div className="absolute inset-0 bg-[#0a0908]/84" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
        <div className="hidden flex-1 flex-col justify-center md:flex">
          <div className="flex items-center gap-4">
            <span className="font-display text-xs tracking-[0.3em] text-[#c3a978]">02</span>
            <span className="h-px w-10 bg-[#c3a978]/60" />
            <p className="text-[10px] tracking-[0.5em] text-[#c3a978]">LIBRARY SYSTEM</p>
          </div>
          <h1 className="font-display mt-8 text-[46px] leading-[1.3] tracking-[0.18em] text-[#f2ede3] lg:text-[58px]">
            让每一册书<br />各归其位
          </h1>
          <div className="mt-9 h-px w-20 bg-[#c3a978]" />
          <p className="mt-8 max-w-sm text-sm leading-8 text-white/50">
            馆藏检索、预约流转、自助借还。<br />从找到一本书，到把它带回家。
          </p>
          <div className="mt-16 flex gap-8 text-[10px] tracking-[0.3em] text-white/35">
            <span>POSTGRESQL 18</span>
            <span>CIRCULATION</span>
          </div>
        </div>
        <div className="w-full md:ml-20 md:w-[420px]">
          <Suspense fallback={<div className="text-sm text-white/60">加载中…</div>}>
            <LoginForm searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
