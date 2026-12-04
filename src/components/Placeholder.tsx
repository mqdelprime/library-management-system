import PortalShell from "./PortalShell";

export default function Placeholder({ title, description }: { title: string; description: string }) {
  return (
    <PortalShell>
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <span>首页</span><span>/</span><span className="text-white/65">{title}</span>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-[#c3a978]">{title}</h1>
        <div className="mt-6 rounded-md border border-dashed border-white/20 bg-[#121110] p-16 text-center">
          <div className="text-5xl">🚧</div>
          <p className="mt-5 font-medium text-[#e6e0d4]">该模块将在后续阶段开放</p>
          <p className="mt-2 text-sm text-white/55">{description}</p>
        </div>
      </div>
    </PortalShell>
  );
}
