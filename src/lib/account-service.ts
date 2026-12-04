// 账号服务：读者账号按学号批量生成（PostgreSQL 版）
import { createHash, randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { readers, users } from "@/lib/db/schema";

export const INITIAL_PASSWORD = "123456";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(`${salt}:${password}`).digest("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return createHash("sha256").update(`${salt}:${password}`).digest("hex") === hash;
}

export type AccountResult = { created: number; skipped: number; detail: string };

export async function generateReaderAccounts(): Promise<AccountResult> {
  const allReaders = await db.select().from(readers).where(eq(readers.isDeleted, 0));
  let created = 0, skipped = 0;
  await db.transaction(async (tx) => {
    for (const r of allReaders) {
      const [exists] = await tx.select().from(users).where(eq(users.username, r.readerNo));
      if (exists) { skipped++; continue; }
      await tx.insert(users).values({
        username: r.readerNo,
        passwordHash: hashPassword(INITIAL_PASSWORD),
        role: "读者",
        readerId: r.id,
      });
      created++;
    }
  });
  return { created, skipped, detail: `新建 ${created} 个，已存在跳过 ${skipped} 个` };
}

export async function resetReaderPassword(userId: number): Promise<boolean> {
  const [user] = await db.select().from(users).where(and(eq(users.id, userId), eq(users.role, "读者")));
  if (!user) return false;
  await db.update(users).set({ passwordHash: hashPassword(INITIAL_PASSWORD) }).where(eq(users.id, userId));
  return true;
}
