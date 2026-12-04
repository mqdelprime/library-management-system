"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { borrowRecords } from "@/lib/db/schema";
import { getCurrentReader } from "@/lib/reader-data";
import { revalidateLibrary } from "@/lib/revalidate";
import { cancelReservation, expireReservations } from "@/lib/reservation-service";
import { redirect } from "next/navigation";

function str(fd: FormData, k: string): string { return String(fd.get(k) ?? "").trim(); }

// 读者只能取消自己的预约：先校验记录归属，再调用统一的取消服务
export async function cancelMyReservation(fd: FormData) {
  const reader = await getCurrentReader();
  const id = Number(str(fd, "id")) || 0;
  if (!reader) redirect("/login?from=/reserve");
  const [record] = await db.select().from(borrowRecords).where(
    and(eq(borrowRecords.id, id), eq(borrowRecords.readerId, reader.id)),
  );
  if (!record) redirect("/reserve?error=" + encodeURIComponent("只能取消自己的预约"));
  const result = await cancelReservation(id);
  revalidateLibrary();
  redirect(`/reserve?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.msg)}`);
}

// 页面挂载后由客户端触发的惰性过期检查（系统维护任务）
export async function expireOnVisit() {
  const result = await expireReservations();
  if (result.expired > 0) revalidateLibrary();
  return { expired: result.expired, detail: result.detail };
}
