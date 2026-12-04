import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies, books, borrowRecords, readers } from "@/lib/db/schema";
import { checkKiosk } from "@/lib/kiosk-auth";

// GET /api/kiosk/reader?card_uid=xxx  或  ?reader_no=学号
// 刷卡后查读者信息 + 在借清单
export async function GET(req: Request) {
  const unauthorized = checkKiosk(req);
  if (unauthorized) return unauthorized;

  const url = new URL(req.url);
  const cardUid = url.searchParams.get("card_uid");
  const readerNo = url.searchParams.get("reader_no");
  if (!cardUid && !readerNo) {
    return NextResponse.json({ ok: false, error: "缺少 card_uid 或 reader_no" }, { status: 400 });
  }

  const [reader] = await db.select().from(readers).where(
    cardUid ? eq(readers.cardUid, cardUid) : eq(readers.readerNo, readerNo!),
  );
  if (!reader) return NextResponse.json({ ok: false, error: "未找到读者" }, { status: 404 });

  const active = await db.select({
    id: borrowRecords.id,
    dueDate: borrowRecords.dueDate,
    title: books.title,
    barcode: bookCopies.barcode,
    overdue: sql<number>`CASE WHEN ${borrowRecords.dueDate} < date('now') THEN 1 ELSE 0 END`,
  }).from(borrowRecords)
    .innerJoin(books, eq(borrowRecords.bookId, books.id))
    .innerJoin(bookCopies, eq(borrowRecords.copyId, bookCopies.id))
    .where(and(eq(borrowRecords.readerId, reader.id), eq(borrowRecords.status, "在借")));

  return NextResponse.json({
    ok: true,
    reader: { id: reader.id, readerNo: reader.readerNo, name: reader.name, status: reader.status, readerType: reader.readerType },
    activeBorrows: active,
  });
}
