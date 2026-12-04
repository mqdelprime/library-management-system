// 会话：课程项目用 cookie 存用户名，答辩时说明真实系统应使用签名 Session/JWT
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export const SESSION_COOKIE = "library_session";

export async function getSessionUser() {
  const store = await cookies();
  const username = store.get(SESSION_COOKIE)?.value;
  if (!username) return null;
  const [user] = await db.select().from(users).where(eq(users.username, username));
  return user ?? null;
}
