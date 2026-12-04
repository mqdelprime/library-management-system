// 自助机认证：课程项目用固定 token 演示。
// 真实场景应使用设备证书 / 动态 token / mTLS，答辩时需说明此限制。
import { NextResponse } from "next/server";

const KIOSK_TOKEN = process.env.KIOSK_TOKEN ?? "library-kiosk-2026";

export function checkKiosk(req: Request): NextResponse | null {
  const token = req.headers.get("x-kiosk-token");
  if (token !== KIOSK_TOKEN) {
    return NextResponse.json({ ok: false, error: "未授权的设备" }, { status: 401 });
  }
  return null;
}
