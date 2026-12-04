import { NextResponse } from "next/server";
import { returnByBarcode } from "@/lib/borrow-service";
import { checkKiosk } from "@/lib/kiosk-auth";
import { revalidateLibrary } from "@/lib/revalidate";

// POST /api/kiosk/return
// body: { "barcode": "TS2024000001" }
// 扫码 → 归还（复用与网页相同的事务逻辑）
export async function POST(req: Request) {
  const unauthorized = checkKiosk(req);
  if (unauthorized) return unauthorized;

  let body: { barcode?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "请求体不是合法 JSON" }, { status: 400 });
  }
  if (!body.barcode) {
    return NextResponse.json({ ok: false, error: "缺少 barcode" }, { status: 400 });
  }

  const result = await returnByBarcode(body.barcode.trim());
  if (result.ok) revalidateLibrary(); // 自助机写库后同步刷新网页缓存
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
