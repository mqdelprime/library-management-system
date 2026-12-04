import Link from "next/link";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  initial?: {
    isbn: string; callNumber: string; title: string; author: string | null;
    publisher: string | null; publishYear: number | null; location: string | null;
    totalCopies: number; acquisitionDate: string | null; source: string; price: string | number | null;
  };
  error?: string;
  submitLabel: string;
};

const field = "w-full rounded-sm border border-white/20 bg-[#121110] px-3 py-2.5 text-sm outline-none focus:border-[#c3a978]";
const label = "block text-sm font-medium text-[#e6e0d4]";

export default function BookForm({ action, initial, error, submitLabel }: Props) {
  return (
    <form action={action} className="rounded-md border border-white/10 bg-[#121110] p-7">
      {error && <p className="mb-5 rounded-sm bg-red-950/40 px-4 py-3 text-sm text-[#F0A396]">✕ {error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="title">书名 *</label>
          <input id="title" name="title" required defaultValue={initial?.title} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="isbn">ISBN *</label>
          <input id="isbn" name="isbn" required defaultValue={initial?.isbn} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="callNumber">索书号 *</label>
          <input id="callNumber" name="callNumber" required placeholder="如 TP311.13/W001" defaultValue={initial?.callNumber} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="author">作者</label>
          <input id="author" name="author" defaultValue={initial?.author ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="publisher">出版社</label>
          <input id="publisher" name="publisher" defaultValue={initial?.publisher ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="publishYear">出版年份</label>
          <input id="publishYear" name="publishYear" type="number" defaultValue={initial?.publishYear ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="totalCopies">馆藏册数</label>
          <input id="totalCopies" name="totalCopies" type="number" min="0" defaultValue={initial?.totalCopies ?? 1} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="location">馆藏位置</label>
          <input id="location" name="location" placeholder="如 三楼A区" defaultValue={initial?.location ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="source">来源</label>
          <select id="source" name="source" defaultValue={initial?.source ?? "采购"} className={`mt-1.5 ${field}`}>
            <option>采购</option><option>捐赠</option><option>其他</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="acquisitionDate">入库日期</label>
          <input id="acquisitionDate" name="acquisitionDate" type="date" defaultValue={initial?.acquisitionDate ?? ""} className={`mt-1.5 ${field}`} />
        </div>
        <div>
          <label className={label} htmlFor="price">单价（元）</label>
          <input id="price" name="price" type="number" step="0.01" min="0" defaultValue={initial?.price ?? ""} className={`mt-1.5 ${field}`} />
        </div>
      </div>
      <div className="mt-7 flex gap-3 border-t border-white/5 pt-6">
        <button type="submit" className="rounded-sm bg-[#c3a978] px-6 py-2.5 text-sm font-medium text-[#111111] hover:bg-[#d4bb8c]">{submitLabel}</button>
        <Link href="/books" className="rounded-sm border border-white/20 px-6 py-2.5 text-sm text-white/65 hover:bg-[#0a0908]">返回列表</Link>
      </div>
    </form>
  );
}
