"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { borrowRecords, readers } from "@/lib/db/schema";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function createReader(formData: FormData) {
  const readerNo = str(formData, "readerNo");
  const name = str(formData, "name");
  if (!readerNo || !name) redirect("/readers/new?error=学号和姓名为必填项");
  await db.insert(readers).values({
    readerNo, name,
    cardUid: str(formData, "cardUid") || null,
    phone: str(formData, "phone") || null,
    email: str(formData, "email") || null,
    readerType: str(formData, "readerType") || "学生",
    maxBorrowLimit: Number(str(formData, "maxBorrowLimit")) || 5,
  });
  revalidateLibrary();
  redirect("/readers?created=1");
}

export async function updateReader(id: number, formData: FormData) {
  const readerNo = str(formData, "readerNo");
  const name = str(formData, "name");
  if (!readerNo || !name) redirect(`/readers/${id}/edit?error=学号和姓名为必填项`);
  await db.update(readers).set({
    readerNo, name,
    cardUid: str(formData, "cardUid") || null,
    phone: str(formData, "phone") || null,
    email: str(formData, "email") || null,
    readerType: str(formData, "readerType") || "学生",
    maxBorrowLimit: Number(str(formData, "maxBorrowLimit")) || 5,
    status: str(formData, "status") || "正常",
  }).where(eq(readers.id, id));
  revalidateLibrary();
  redirect("/readers?updated=1");
}

export async function deleteReader(formData: FormData) {
  const id = Number(str(formData, "id")) || 0;
  if (id > 0) {
    const active = await db.select().from(borrowRecords).where(
      and(eq(borrowRecords.readerId, id), eq(borrowRecords.status, "在借")),
    );
    if (active.length === 0) {
      await db.delete(readers).where(eq(readers.id, id));
      revalidateLibrary();
      redirect("/readers?deleted=1");
    }
    redirect("/readers?error=该读者有未归还图书，不能删除");
  }
  redirect("/readers");
}
