// 应用层权限控制：请求到达页面前的"门卫"（评分项 10）
// 读者：首页 / 图书检索(/catalog) / 图书详情(/books/<id>) / 我的预约(/reserve)
// 管理员：首页 / 图书管理 / 借阅办理 / 预约管理 / 统计报表 / 读者管理 / 账号管理 / 数据导入
// 个人预约 /reserve 仅读者可用；管理员访问时跳到预约管理 /reserve/manage
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "library_session";
const PUBLIC_PATHS = ["/login", "/api/kiosk", "/images", "/samples", "/api-docs"];
const READER_ONLY_PATHS = ["/reserve"];

// 判断是否为管理员专属路径
function isAdminPath(pathname: string): boolean {
  if (["/books", "/stats", "/readers", "/accounts", "/import", "/backup", "/reserve/manage"].includes(pathname)) return true;
  // 子路径也要拦：/borrow/new 是人工借书页，读者不能访问或提交。
  if (pathname === "/borrow" || pathname.startsWith("/borrow/")) return true;
  if (pathname.startsWith("/books/")) {
    // /books/1 是读者可看的详情页；new/edit/delete 是管理页
    return pathname === "/books/new" || /\/(new|edit|delete)(\/|$)/.test(pathname);
  }
  return pathname.startsWith("/readers/") || pathname.startsWith("/accounts/");
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const username = req.cookies.get(SESSION_COOKIE)?.value;
  if (!username) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (username === "admin" && READER_ONLY_PATHS.includes(pathname)) {
    return NextResponse.redirect(new URL("/reserve/manage", req.url));
  }

  if (isAdminPath(pathname) && username !== "admin") {
    return NextResponse.redirect(new URL("/catalog", req.url));
  }

  return NextResponse.next();
}

export const config = {
  // 排除静态资源、图片、示例文件与 API 文档，避免这些请求也跑权限逻辑
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api-docs|images|samples).*)"],
};
