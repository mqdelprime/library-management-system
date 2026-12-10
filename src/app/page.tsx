import Image from "next/image";
import { Suspense } from "react";
import Link from "next/link";
import { getHomeStats } from "@/lib/queries";
import { getSessionUser } from "@/lib/session";

async function HeroStats() {
  const row = await getHomeStats();
  const stats = [
    { value: row.titles, label: "馆藏书目" },
    { value: row.copies, label: "馆藏总量" },
    { value: row.available, label: "当前可借" },
  ];
  return (
    <div className="mt-14 flex divide-x divide-white/15 border-t border-white/10 pt-8">
      {stats.map((s) => (
        <div key={s.label} className="px-9 first:pl-0">
          <div className="font-display text-3xl font-light tabular-nums text-[#f2ede3] md:text-4xl">{s.value}</div>
          <div className="mt-2 text-[10px] tracking-[0.3em] text-white/45">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

const readerServices = [
  { no: "01", href: "/catalog", title: "图书检索", desc: "按书名、作者、索书号与 ISBN 查询馆藏" },
  { no: "02", href: "/reserve", title: "我的预约", desc: "查看预约状态、保留时限与取书位置" },
  { no: "03", href: "/api-docs", title: "自助借还", desc: "借还机接口说明与状态流转规则" },
];

const adminServices = [
  { no: "01", href: "/books", title: "图书管理", desc: "维护书目与单册状态，单本新增入口在页内" },
  { no: "02", href: "/borrow", title: "借阅办理", desc: "办理人工借还、查询流水与逾期记录" },
  { no: "03", href: "/reserve/manage", title: "预约管理", desc: "处理预约取消、取书确认与过期释放" },
  { no: "04", href: "/backup", title: "备份还原", desc: "整库导出 SQL 快照，一键覆盖恢复，无需命令行" },
];

async function HomeServices() {
  const user = await getSessionUser();
  const isAdmin = user?.role === "管理员";
  const services = isAdmin ? adminServices : readerServices;
  return (
    <div className="mt-14 divide-y divide-white/10">
      {services.map((s) => (
        <Link key={s.no} href={s.href} className="group flex items-baseline gap-8 py-7">
          <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center text-xs tracking-widest text-[#c3a978] transition-colors duration-200 group-hover:bg-[#c3a978] group-hover:text-[#0a0908]">{s.no}</span>
          <span className="font-display w-40 shrink-0 text-xl tracking-[0.15em] text-[#f2ede3] transition-colors group-hover:text-[#c3a978]">{s.title}</span>
          <span className="flex-1 text-xs leading-6 tracking-wider text-white/40">{s.desc}</span>
          <span className="text-[#c3a978] opacity-0 transition-opacity group-hover:opacity-100">→</span>
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="bg-[#0a0908]">
      <section className="relative h-[88vh] min-h-[680px] overflow-hidden bg-[#070605]">
        <Image src="/images/banner-library-v2.webp" alt="图书馆" fill priority sizes="100vw" className="object-cover object-right" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/65 to-transparent" />
        <div className="absolute inset-0 mx-auto flex max-w-6xl flex-col justify-center px-6">
          <div className="flex items-center gap-4">
            <span className="font-display text-xs tracking-[0.3em] text-[#c3a978]">01</span>
            <span className="h-px w-10 bg-[#c3a978]/60" />
            <p className="text-[10px] tracking-[0.5em] text-[#c3a978]">LIBRARY · CATALOG AND CIRCULATION</p>
          </div>
          <h1 className="font-display mt-8 text-[56px] leading-[1.08] tracking-[0.2em] text-[#f2ede3] md:text-[92px]">图书馆</h1>
          <div className="mt-8 h-px w-24 bg-[#c3a978]" />
          <p className="mt-8 max-w-md text-sm leading-8 tracking-[0.08em] text-white/55">
            馆藏检索、借阅办理、预约与统计，<br />一站式服务。
          </p>

          <form action="/catalog" className="mt-12 flex max-w-lg items-center border-b border-white/25 pb-3 transition-colors focus-within:border-[#c3a978]">
            <input name="q" placeholder="书名 / 作者 / ISBN / 索书号"
              className="min-w-0 flex-1 bg-transparent text-sm tracking-wider text-[#f2ede3] outline-none placeholder:text-white/35" />
            <button type="submit" className="ml-4 flex items-center gap-3 text-[11px] tracking-[0.3em] text-[#c3a978]">
              检索 <span className="gold-action h-8 w-8 text-xs" aria-hidden>→</span>
            </button>
          </form>

          <Suspense fallback={null}><HeroStats /></Suspense>
        </div>

        <div className="absolute right-10 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-5 md:flex">
          <p className="text-[10px] tracking-[0.38em] text-white/35">CATALOG / CIRCULATION / RESERVATION</p>
          <div className="h-24 w-px bg-[#c3a978]/40" />
          <p className="font-display text-xs tracking-[0.3em] text-[#c3a978]">2026</p>
        </div>

        <div className="absolute inset-x-0 bottom-8 mx-auto flex max-w-6xl items-center px-6 text-[10px] tracking-[0.35em] text-white/35">
          <span>SCROLL TO EXPLORE</span>
          <span className="ml-4 h-px w-16 bg-white/20" />
        </div>
      </section>

      <section className="bg-[#121110]">
        <div className="mx-auto max-w-6xl px-6 py-28">
          <div className="flex items-baseline gap-5">
            <h2 className="font-display text-2xl tracking-[0.2em] text-[#c3a978]">服务入口</h2>
            <span className="text-[10px] tracking-[0.4em] text-white/35">SERVICES</span>
          </div>
          <Suspense fallback={<div className="mt-14 text-sm text-white/45">正在读取服务入口…</div>}>
            <HomeServices />
          </Suspense>
        </div>
      </section>

      <section className="relative h-[520px] overflow-hidden">
        <Image src="/images/banner-campus-v2.webp" alt="书库" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-black/70" />
        <div className="absolute inset-0 mx-auto flex max-w-6xl flex-col justify-center px-6">
          <p className="text-[10px] tracking-[0.5em] text-[#c3a978]">ABOUT</p>
          <p className="font-display mt-7 max-w-2xl text-2xl leading-[1.7] tracking-[0.12em] text-[#f2ede3] md:text-3xl">
            以中国图书馆分类法编目，<br />让每一册书各归其位。
          </p>
          <Link href="/catalog" className="mt-10 inline-flex w-fit items-center gap-4 border-b border-[#c3a978]/50 pb-2 text-[11px] tracking-[0.35em] text-[#f2ede3] transition-colors hover:border-[#c3a978] hover:text-[#c3a978]">
            浏览全部馆藏 <span className="gold-action h-6 w-6 text-[11px]" aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
