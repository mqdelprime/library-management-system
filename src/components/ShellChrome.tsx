"use client";

import { usePathname } from "next/navigation";

// 全局页面骨架：顶部导航与页脚放在 layout 里，切换页面时只替换中间内容。
// 登录页是全屏背景，单独隐藏导航与页脚。
export default function ShellChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLogin = pathname === "/login";

  return (
    <div className="flex min-h-screen flex-col bg-[#0a0908]">
      {!isLogin && header}
      <div className="flex-1">{children}</div>
      {!isLogin && footer}
    </div>
  );
}
