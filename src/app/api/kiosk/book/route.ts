import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies, books } from "@/lib/db/schema";
import { checkKiosk } from "@/lib/kiosk-auth";

// GET /api/kiosk/book?barcode=TS2024000001  或  ?call_number=TP311.13/W001
// 扫码后查图书信息与可借单册
export async function GET(req: Request) {
  const unauthorized = checkKiosk(req);
  if (unauthorized) return unauthorized;

  const url = new URL(req.url);
  const barcode = url.searchParams.get("barcode");
  const callNumber = url.searchParams.get("call_number");
  if (!barcode && !callNumber) {
    return NextResponse.json({ ok: false, error: "缺少 barcode 或 call_number" }, { status: 400 });
  }

  let bookId: number | undefined;
  if (barcode) {
    const [copy] = await db.select().from(bookCopies).where(eq(bookCopies.barcode, barcode));
    bookId = copy?.bookId;
  } else {
    const [found] = await db.select().from(books).where(eq(books.callNumber, callNumber!));
    bookId = found?.id;
  }
  if (!bookId) return NextResponse.json({ ok: false, error: "未找到图书" }, { status: 404 });
  const [book] = await db.select().from(books).where(eq(books.id, bookId));
  if (!book) return NextResponse.json({ ok: false, error: "未找到图书" }, { status: 404 });

  const copies = await db.select({ barcode: bookCopies.barcode, copyNumber: bookCopies.copyNumber, status: bookCopies.status })
    .from(bookCopies).where(eq(bookCopies.bookId, book.id));

  return NextResponse.json({
    ok: true,
    book: {
      id: book.id, title: book.title, author: book.author, callNumber: book.callNumber,
      totalCopies: book.totalCopies, availableCopies: book.availableCopies,
    },
    copies,
  });
}
