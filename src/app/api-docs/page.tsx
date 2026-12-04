import Link from "next/link";
import PortalShell from "@/components/PortalShell";

const apis = [
  {
    method: "GET", path: "/api/kiosk/reader?reader_no=2024010001",
    desc: "刷卡查读者 + 在借清单",
    body: "（无请求体，参数在 URL）",
  },
  {
    method: "GET", path: "/api/kiosk/book?barcode=TS2024000001",
    desc: "扫码查图书信息与各单册状态",
    body: "（无请求体，参数在 URL）",
  },
  {
    method: "POST", path: "/api/kiosk/borrow",
    desc: "自助借书（刷卡学号 + 扫码条码）",
    body: '{ "reader_no": "2024010001", "barcode": "TS2024000001" }',
  },
  {
    method: "POST", path: "/api/kiosk/checkout",
    desc: "取书出库（推荐）：有预约则把预约转为在借；无预约则直接借出在架单册",
    body: '{ "reader_no": "2024010001", "barcode": "TS2024000002" }',
  },
  {
    method: "POST", path: "/api/kiosk/return",
    desc: "自助还书（扫码条码）",
    body: '{ "barcode": "TS2024000002" }',
  },
];

export default function ApiDocsPage() {
  return (
    <PortalShell>
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-[#c3a978]">首页</Link><span>/</span><span className="text-white/65">自助机接口</span>
        </div>
        <h1 className="font-display mt-4 text-2xl tracking-[0.2em] text-[#c3a978]">自助借还机 API</h1>
        <p className="mt-1 text-sm text-white/55">外部设备通过 HTTP 调用，与网页共用同一套借还事务逻辑</p>

        <div className="mt-6 rounded-md border border-amber-200 bg-amber-950/40 p-5 text-sm text-amber-800">
          <strong>认证方式：</strong>所有请求需在请求头带 <code className="rounded bg-[#121110] px-1.5 py-0.5 font-mono text-xs">x-kiosk-token: library-kiosk-2026</code>。
          这是课程项目用的固定 token 演示；真实系统应使用设备证书或动态令牌。
        </div>

        <div className="mt-6 space-y-4">
          {apis.map((api) => (
            <div key={api.path} className="rounded-md border border-white/10 bg-[#121110] p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-sm px-2.5 py-1 font-mono text-xs font-bold ${api.method === "GET" ? "bg-sky-950/40 text-[#9FC5E8]" : "bg-emerald-950/40 text-[#9FD4AE]"}`}>{api.method}</span>
                <code className="font-mono text-sm text-[#f2ede3]">{api.path}</code>
              </div>
              <p className="mt-3 text-sm text-white/65">{api.desc}</p>
              {api.body !== "（无请求体，参数在 URL）" && (
                <pre className="mt-3 overflow-x-auto rounded-sm bg-black/60 p-4 text-xs text-[#e6e0d4]">{api.body}</pre>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-6">
          <h2 className="font-semibold text-[#c3a978]">借书的两条路径</h2>
          <ol className="mt-4 space-y-3 text-sm leading-6 text-white/65">
            <li><strong className="text-[#c3a978]">线上预约：</strong>读者在图书详情页预约 → 系统锁定单册并扣库存 → 读者按馆藏位置到馆取书 → 自助机调用 <code className="font-mono text-xs">/api/kiosk/checkout</code> → 预约记录流转为在借（不重复扣库存）。</li>
            <li><strong className="text-[#c3a978]">线下找书：</strong>读者请管理员找书 → 管理员告知位置 → 读者到馆后同样扫条码调用 <code className="font-mono text-xs">/api/kiosk/checkout</code>，此时按在架单册直接借出。</li>
          </ol>
          <p className="mt-4 text-xs text-white/55">状态机：预约 →（取书 / 管理员确认）→ 在借 →（还书）→ 已还；旁路为取消 / 过期释放。</p>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-6">
          <h2 className="font-semibold text-[#c3a978]">预约锁定与直接借书的边界</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-white/65">
            <li><strong className="text-[#c3a978]">预约锁定：</strong>预约成功时系统会锁定对应单册并扣减可借数；馆藏只有一本时，他人即使拿到实体书也无法直接借出。</li>
            <li><strong className="text-[#c3a978]">他人扫码：</strong><code className="font-mono text-xs">/api/kiosk/checkout</code> 找不到「当前读者 + 当前单册」的预约后会走普通借书；但普通借书只接受「在架」单册，因此返回「单册不存在或不可借」。</li>
            <li><strong className="text-[#c3a978]">预约者本人扫码：</strong>会走预约取书分支，记录从「预约」流转为「在借」，库存不重复扣减。</li>
            <li><strong className="text-[#c3a978]">过期未清理：</strong>预约过期但尚未被读者页或管理端过期扫描释放前，单册仍是「预约锁定」；释放后恢复「在架」，才能被他人直接借出。</li>
          </ul>
          <p className="mt-4 text-xs text-white/45">实测：锁定单册由其他可借读者扫码被拒；预约者本人扫码返回「取书成功」。测试在事务中执行并回滚，未改动演示数据。</p>
        </div>

        <div className="mt-6 rounded-md border border-white/10 bg-[#121110] p-6">
          <h2 className="font-semibold text-[#c3a978]">curl 调用示例</h2>
          <pre className="mt-3 overflow-x-auto rounded-sm bg-black/60 p-4 text-xs text-[#e6e0d4]">{`curl -X POST http://127.0.0.1:3100/api/kiosk/checkout \\
  -H "Content-Type: application/json" \\
  -H "x-kiosk-token: library-kiosk-2026" \\
  -d '{"reader_no":"2024010001","barcode":"TS2024000002"}'`}</pre>
        </div>
      </div>
    </PortalShell>
  );
}
