import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/PortalShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "图书管理系统",
  description: "课程项目 · 图书管理后台",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN">
      <body className="min-h-full bg-[#0a0908] font-sans text-[#f2ede3] antialiased">
        <Suspense fallback={<div className="min-h-screen bg-[#0a0908]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
