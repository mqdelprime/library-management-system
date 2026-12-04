"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "仪表盘", icon: "▦" },
  { href: "/books", label: "图书管理", icon: "▤" },
  { href: "/readers", label: "读者管理", icon: "◍" },
  { href: "/borrow", label: "借阅管理", icon: "⇄" },
  { href: "/stats", label: "统计报表", icon: "▥" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-white/10 bg-[#121110]">
      <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
        <span className="text-xl">📚</span>
        <span className="font-semibold">图书管理系统</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                active
                  ? "bg-sky-950/40 font-medium text-[#9FC5E8]"
                  : "text-white/65 hover:bg-white/5"
              }`}
            >
              <span className="w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
        {nav.some((n) => n.href === pathname) === false && (
          <span className="sr-only">未匹配菜单项</span>
        )}
      </nav>
      <div className="border-t border-white/10 p-4 text-xs text-white/45">
        课程项目 · v1.0
      </div>
    </aside>
  );
}
