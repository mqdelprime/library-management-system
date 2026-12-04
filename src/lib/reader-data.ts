// 读者个人数据：依赖 cookie 会话，因此不能用 "use cache"
// 这里只查当前登录读者自己的记录，杜绝看到别人数据
import { cookies } from "next/headers";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies, books, borrowRecords, readers } from "@/lib/db/schema";
import { SESSION_COOKIE } from "@/lib/session";

export async function getCurrentReader() {
  const store = await cookies();
  const username = store.get(SESSION_COOKIE)?.value;
  if (!username) return null;
  const [reader] = await db.select().from(readers).where(eq(readers.readerNo, username));
  return reader ?? null;
}

// 当前读者的全部借阅/预约流水（含过期时间与馆藏位置）
export async function getMyRecords() {
  const reader = await getCurrentReader();
  if (!reader) return [];
  return await db.select({
    id: borrowRecords.id,
    status: borrowRecords.status,
    borrowDate: borrowRecords.borrowDate,
    dueDate: borrowRecords.dueDate,
    returnDate: borrowRecords.returnDate,
    reservedUntil: borrowRecords.reservedUntil,
    channel: borrowRecords.channel,
    overdueDays: sql<number>`case
      when ${borrowRecords.status} = '在借'
       and ${borrowRecords.dueDate} < current_date
      then fn_overdue_days(${borrowRecords.dueDate})
      else 0
    end`,
    title: books.title,
    callNumber: books.callNumber,
    location: books.location,
    barcode: bookCopies.barcode,
  }).from(borrowRecords)
    .innerJoin(books, eq(borrowRecords.bookId, books.id))
    .innerJoin(bookCopies, eq(borrowRecords.copyId, bookCopies.id))
    .where(and(
      eq(borrowRecords.readerId, reader.id),
      inArray(borrowRecords.status, ["预约", "在借", "已还", "已取消"]),
    ))
    .orderBy(desc(borrowRecords.id));
}
