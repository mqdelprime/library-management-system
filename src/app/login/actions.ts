"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { verifyPassword } from "@/lib/account-service";
import { SESSION_COOKIE } from "@/lib/session";

export async function login(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "");
  const [user] = await db.select().from(users).where(eq(users.username, username));
  if (!user || !verifyPassword(password, user.passwordHash)) {
    redirect(`/login?error=${encodeURIComponent("账号或密码错误")}`);
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, user.username, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  // 只接受已知站内页面，防止开放重定向，也避免 //evil.com 被规整成 /evil.com 后落到 404
  const knownPaths = ["/catalog", "/books", "/borrow", "/reserve", "/stats", "/readers", "/accounts", "/import", "/api-docs"];
  const safeFrom = from === "/" || knownPaths.some((p) => from.startsWith(p)) ? from : "/";
  const isAdminPath = ["/import", "/accounts", "/readers", "/borrow", "/stats", "/reserve/manage"].some((p) => safeFrom.startsWith(p));
  const isReaderPath = safeFrom === "/reserve";

  // 回跳地址可能带中文查询串，Location 头必须是 ASCII
  const target = encodeURI(safeFrom);
  // 管理员不进读者个人页，读者不进管理页
  if (user.role === "管理员") redirect(isReaderPath ? "/reserve/manage" : target);
  redirect(isAdminPath ? "/" : target);
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
