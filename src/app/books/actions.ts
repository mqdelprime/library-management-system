"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies, books, borrowRecords } from "@/lib/db/schema";
import { BARCODE_PREFIX, nextBarcodeSeq } from "@/lib/barcode";
import { validDateOrToday } from "@/lib/date";
import { getCurrentReader } from "@/lib/reader-data";
import { getSessionUser } from "@/lib/session";
import { createReservation } from "@/lib/reservation-service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}
function num(formData: FormData, key: string, fallback = 0): number {
  const v = str(formData, key);
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function fail(path: string, message: string): never {
  console.error("图书操作失败：", message);
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createBook(formData: FormData) {
  const isbn = str(formData, "isbn");
  const callNumber = str(formData, "callNumber");
  const title = str(formData, "title");
  if (!isbn || !callNumber || !title) fail("/books/new", "ISBN、索书号和书名为必填项");

  const total = Math.max(1, num(formData, "totalCopies", 1));
  try {
    await db.transaction(async (tx) => {
      const [inserted] = await tx.insert(books).values({
        isbn, callNumber, title,
        author: str(formData, "author") || null,
        publisher: str(formData, "publisher") || null,
        publishYear: num(formData, "publishYear", 0) || null,
        location: str(formData, "location") || null,
        totalCopies: 0,
        availableCopies: 0,
        acquisitionDate: validDateOrToday(str(formData, "acquisitionDate")),
        source: str(formData, "source") || "采购",
        price: String(num(formData, "price", 0) || 0),
      }).returning({ id: books.id });

      // 书目与单册必须同生共死：没有单册就无法扫码借阅。
      let seq = await nextBarcodeSeq();
      for (let c = 0; c < total; c++) {
        await tx.insert(bookCopies).values({
          bookId: inserted.id,
          barcode: `${BARCODE_PREFIX}${String(seq++).padStart(6, "0")}`,
          copyNumber: `/${c + 1}`,
          status: "在架",
          location: str(formData, "location") || null,
        });
      }
      await tx.update(books).set({
        totalCopies: total,
        availableCopies: total,
      }).where(eq(books.id, inserted.id));
    });
  } catch (error) {
    console.error("新增图书失败", error);
    fail("/books/new", "新增失败：ISBN 或索书号可能重复，请检查后重试");
  }
  revalidateLibrary();
  redirect("/books?created=1");
}

export async function updateBook(id: number, formData: FormData) {
  const isbn = str(formData, "isbn");
  const callNumber = str(formData, "callNumber");
  const title = str(formData, "title");
  if (!isbn || !callNumber || !title) fail(`/books/${id}/edit`, "ISBN、索书号和书名为必填项");

  const editPath = `/books/${id}/edit`;
  const [current] = await db.select().from(books).where(eq(books.id, id));
  if (!current) fail(editPath, "图书不存在");

  try {
    const borrowed = Math.max(0, current.totalCopies - current.availableCopies);
    const total = Math.max(1, num(formData, "totalCopies", 1));
    if (total < borrowed) fail(editPath, `当前有 ${borrowed} 册在借，馆藏总数不能小于该数值`);
    const desiredAvailable = total - borrowed;

    await db.transaction(async (tx) => {
      await tx.update(books).set({
        isbn, callNumber, title,
        author: str(formData, "author") || null,
        publisher: str(formData, "publisher") || null,
        publishYear: num(formData, "publishYear", 0) || null,
        location: str(formData, "location") || null,
        totalCopies: total,
        availableCopies: desiredAvailable,
        acquisitionDate: validDateOrToday(str(formData, "acquisitionDate") || current.acquisitionDate || undefined),
        source: str(formData, "source") || "采购",
        price: String(num(formData, "price", 0) || 0),
      }).where(eq(books.id, id));

      // 馆藏册数变化时同步单册：增加则生成新条码，减少则把多余在架单册标记为剔除。
      const shelf = await tx.select({ id: bookCopies.id }).from(bookCopies).where(
        sql`${bookCopies.bookId} = ${id} AND ${bookCopies.status} = '在架'`,
      );
      if (desiredAvailable > shelf.length) {
        let seq = await nextBarcodeSeq();
        for (let c = 0; c < desiredAvailable - shelf.length; c++) {
          await tx.insert(bookCopies).values({
            bookId: id,
            barcode: `${BARCODE_PREFIX}${String(seq++).padStart(6, "0")}`,
            copyNumber: `/${shelf.length + c + 1}`,
            status: "在架",
            location: str(formData, "location") || null,
          });
        }
      } else if (desiredAvailable < shelf.length) {
        const extra = shelf.slice(desiredAvailable);
        for (const copy of extra) {
          await tx.update(bookCopies).set({ status: "剔除" }).where(eq(bookCopies.id, copy.id));
        }
      }
    });
  } catch (error) {
    console.error("更新图书失败", error);
    fail(editPath, "更新失败：ISBN 或索书号可能重复，请检查后重试");
  }
  revalidateLibrary();
  redirect("/books?updated=1");
}

// 读者在图书详情页发起预约
export async function reserveFromDetail(formData: FormData) {
  const bookId = num(formData, "bookId", 0);
  const user = await getSessionUser();
  if (user?.role === "管理员") redirect("/books?error=" + encodeURIComponent("管理员无需预约，请到借阅办理或预约管理操作"));
  const reader = await getCurrentReader();
  if (!reader) redirect(`/login?from=/books/${bookId}`);
  const result = await createReservation(reader.id, bookId);
  revalidateLibrary();
  redirect(`/reserve?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.msg)}`);
}

export async function deleteBook(formData: FormData) {
  const id = num(formData, "id", 0);
  if (id > 0) {
    const [history] = await db.select({ id: borrowRecords.id }).from(borrowRecords)
      .where(eq(borrowRecords.bookId, id)).limit(1);
    if (history) fail("/books", "该图书已有借阅记录，不能删除，请改为下架");
    try {
      await db.transaction(async (tx) => {
        await tx.delete(bookCopies).where(eq(bookCopies.bookId, id));
        await tx.delete(books).where(eq(books.id, id));
      });
    } catch (error) {
      console.error("删除图书失败", error);
      fail("/books", "删除失败，请稍后重试");
    }
    revalidateLibrary();
  }
  redirect("/books?deleted=1");
}
