"use client";

import { usePathname } from "next/navigation";

// 全局内容区骨架：只在真正等待页面数据时出现。
// 顶部导航和页脚在 layout 里，不受这里影响，所以不会整页白屏。
// 登录页是全屏背景，单独跳过骨架。
export default function Loading() {
  const pathname = usePathname();
  if (pathname === "/login") return <div className="min-h-screen bg-[#070605]" />;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12" aria-busy="true" aria-label="页面加载中">
      {/* 面包屑 */}
      <div className="h-2.5 w-28 animate-pulse rounded-sm bg-white/10" />

      {/* 标题与副标题 */}
      <div className="mt-6 h-5 w-44 animate-pulse rounded-sm bg-white/10" />
      <div className="mt-3 h-2.5 w-60 animate-pulse rounded-sm bg-white/5" />

      {/* 内容面板 */}
      <div className="mt-8 rounded-md border border-white/10 bg-[#121110] p-6">
        <div className="h-3 w-24 animate-pulse rounded-sm bg-white/5" />
        <div className="mt-6 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-3 w-1/4 animate-pulse rounded-sm bg-white/5" />
              <div className="h-3 w-1/3 animate-pulse rounded-sm bg-white/5" />
              <div className="h-3 w-1/6 animate-pulse rounded-sm bg-white/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
