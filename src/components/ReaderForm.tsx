import Link from "next/link";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  initial?: {
    readerNo: string; name: string; cardUid: string | null; phone: string | null;
    email: string | null; readerType: string; maxBorrowLimit: number; status: string;
  };
  error?: string;
  submitLabel: string;
};

const field = "w-full rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm outline-none focus:border-[#c3a978]";
const label = "block text-sm font-medium text-[#e6e0d4]";

export default function ReaderForm({ action, initial, error, submitLabel }: Props) {
  return (
    <form action={action} className="rounded-md border border-white/10 bg-[#121110] p-7">
      {error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="readerNo">学号 / 编号 *</label>
          <input id="readerNo" name="readerNo" required defaultValue={initial?.readerNo} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="name">姓名 *</label>
          <input id="name" name="name" required defaultValue={initial?.name} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="cardUid">卡片编号</label>
          <input id="cardUid" name="cardUid" placeholder="刷卡读到的物理卡号（可留空）" defaultValue={initial?.cardUid ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="phone">手机号</label>
          <input id="phone" name="phone" defaultValue={initial?.phone ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="readerType">读者类型</label>
          <select id="readerType" name="readerType" defaultValue={initial?.readerType ?? "学生"} className={`mt-1.5 ${field}`}>
            <option>学生</option><option>教师</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="maxBorrowLimit">最大可借册数</label>
          <input id="maxBorrowLimit" name="maxBorrowLimit" type="number" min="1" defaultValue={initial?.maxBorrowLimit ?? 5} className={`mt-1.5 ${field}`} />
        </div>
        {initial && (
          <div>
            <label className={label} htmlFor="status">状态</label>
            <select id="status" name="status" defaultValue={initial.status} className={`mt-1.5 ${field}`}>
              <option>正常</option><option>挂失</option><option>黑名单</option>
            </select>
          </div>
        )}
      </div>
      <div className="mt-7 flex gap-3 border-t border-white/5 pt-6">
        <button type="submit" className="rounded-sm bg-[#c3a978] px-6 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">{submitLabel}</button>
        <Link href="/readers" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">返回列表</Link>
      </div>
    </form>
  );
}
