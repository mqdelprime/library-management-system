import { NextResponse } from "next/server";
import { kioskCheckout } from "@/lib/reservation-service";
import { checkKiosk } from "@/lib/kiosk-auth";
import { revalidateLibrary } from "@/lib/revalidate";

// POST /api/kiosk/checkout
// body: { "reader_no": "2024010001", "barcode": "TS2024000002" }
// 自助借还机「取书」统一入口：
//   有预约 → 预约记录流转为在借（库存已在预约时扣锁）
//   无预约 → 直接借出在架单册（管理员线下找书的场景）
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

  const result = await kioskCheckout(body.reader_no, body.barcode);
  if (result.ok) revalidateLibrary();
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
