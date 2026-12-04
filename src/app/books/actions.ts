"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { books } from "@/lib/db/schema";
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

export async function createBook(formData: FormData) {
  const isbn = str(formData, "isbn");
  const callNumber = str(formData, "callNumber");
  const title = str(formData, "title");
  if (!isbn || !callNumber || !title) redirect("/books/new?error=必填项未完成");

  const total = num(formData, "totalCopies", 1);
  await db.insert(books).values({
    isbn, callNumber, title,
    author: str(formData, "author") || null,
    publisher: str(formData, "publisher") || null,
    publishYear: num(formData, "publishYear", 0) || null,
    location: str(formData, "location") || null,
    totalCopies: total,
    availableCopies: total,
    acquisitionDate: str(formData, "acquisitionDate") || null,
    source: str(formData, "source") || "采购",
    price: String(num(formData, "price", 0) || 0),
  });
  revalidateLibrary();
  redirect("/books?created=1");
}

export async function updateBook(id: number, formData: FormData) {
  const isbn = str(formData, "isbn");
  const callNumber = str(formData, "callNumber");
  const title = str(formData, "title");
  if (!isbn || !callNumber || !title) redirect(`/books/${id}/edit?error=必填项未完成`);

  const total = num(formData, "totalCopies", 1);
  await db.update(books).set({
    isbn, callNumber, title,
    author: str(formData, "author") || null,
    publisher: str(formData, "publisher") || null,
    publishYear: num(formData, "publishYear", 0) || null,
    location: str(formData, "location") || null,
    totalCopies: total,
    acquisitionDate: str(formData, "acquisitionDate") || null,
    source: str(formData, "source") || "采购",
    price: String(num(formData, "price", 0) || 0),
  }).where(eq(books.id, id));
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
    await db.delete(books).where(eq(books.id, id));
    revalidateLibrary();
  }
  redirect("/books?deleted=1");
}
