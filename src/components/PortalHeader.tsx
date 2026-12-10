"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

// 读者只看查书与自己的预约；管理员额外看到借阅、管理、统计
const readerNav = [
  { href: "/", label: "首页" },
  { href: "/catalog", label: "图书检索" },
  { href: "/reserve", label: "我的预约" },
];
const adminNav = [
  { href: "/", label: "首页" },
  { href: "/books", label: "图书管理" },
  { href: "/import", label: "新书入库" },
  { href: "/borrow", label: "借阅办理" },
  { href: "/reserve/manage", label: "预约管理" },
  { href: "/stats", label: "统计报表" },
  { href: "/backup", label: "备份还原" },
];

type UserInfo = { username: string; role: string } | null;

export default function PortalHeader({ user }: { user?: UserInfo }) {
  const pathname = usePathname();
  const isAdmin = user?.role === "管理员";
  const nav = isAdmin ? adminNav : readerNav;
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0a0908]/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex shrink-0 items-baseline gap-4">
          <span className="font-display text-xl tracking-[0.3em] text-[#c3a978]">图书馆</span>
          <span className="hidden text-[9px] tracking-[0.45em] text-white/35 sm:inline">LIBRARY</span>
        </Link>
        <nav className="nav-blocks ml-10 mr-8 hidden flex-1 md:flex" aria-label="主导航">
          {nav.map((item) => {
            const active = pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`)) ||
              (item.href === "/catalog" && pathname.startsWith("/books/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={active}
                aria-current={active ? "page" : undefined}
                className="nav-block"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-4">
          {user ? (
            <>
              <span className="hidden text-xs text-white/55 sm:inline">
                {user.role} · <span className="text-[#c3a978]">{user.username}</span>
              </span>
              <form action={logout}>
                <button type="submit" className="gold-action px-3 py-2 text-[12px] tracking-[0.16em]">退出</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="gold-action px-5 py-2 text-[12px] tracking-[0.16em]">
              登录
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
