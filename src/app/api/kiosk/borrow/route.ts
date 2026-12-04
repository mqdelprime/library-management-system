import { NextResponse } from "next/server";
import { borrowByBarcode } from "@/lib/borrow-service";
import { checkKiosk } from "@/lib/kiosk-auth";
import { revalidateLibrary } from "@/lib/revalidate";

// POST /api/kiosk/borrow
// body: { "reader_no": "2024010001", "barcode": "TS2024000001" }
// 刷卡 + 扫码 → 借书（复用与网页相同的事务逻辑）
export async function POST(req: Request) {
  const unauthorized = checkKiosk(req);
  if (unauthorized) return unauthorized;

  let body: { reader_no?: string; barcode?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "请求体不是合法 JSON" }, { status: 400 });
  }
  if (!body.reader_no || !body.barcode) {
    return NextResponse.json({ ok: false, error: "缺少 reader_no 或 barcode" }, { status: 400 });
  }

  const result = await borrowByBarcode(body.reader_no.trim(), body.barcode.trim());
  if (result.ok) revalidateLibrary(); // 自助机写库后同步刷新网页缓存
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
