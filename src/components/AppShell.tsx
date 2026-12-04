import Sidebar from "./Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#121110] px-8">
          <span className="text-sm text-white/55">管理后台</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded-full bg-white/5 px-3 py-1.5">管理员</span>
          </div>
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
