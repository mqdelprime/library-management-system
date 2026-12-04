import { Suspense } from "react";
import PortalHeader from "./PortalHeader";
import PortalFooter from "./PortalFooter";
import ShellChrome from "./ShellChrome";
import { getSessionUser } from "@/lib/session";

export async function HeaderWithSession() {
  const user = await getSessionUser();
  return <PortalHeader user={user ? { username: user.username, role: user.role } : null} />;
}

// 页面内部用的薄包装：真正的导航和页脚已经提到 root layout，
// 这里不再重复渲染，避免每个页面切换时顶部被卸载重建。
export default function PortalShell({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

// root layout 使用的完整骨架
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ShellChrome
      header={
        <Suspense fallback={<div className="h-16 border-b border-white/10 bg-[#121110]" />}>
          <HeaderWithSession />
        </Suspense>
      }
      footer={<PortalFooter />}
    >
      {children}
    </ShellChrome>
  );
}
