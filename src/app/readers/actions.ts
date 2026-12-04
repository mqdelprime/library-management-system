"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { borrowRecords, readers, users } from "@/lib/db/schema";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}
function fail(path: string, message: string): never {
  console.error("读者操作失败：", message);
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createReader(formData: FormData) {
  const readerNo = str(formData, "readerNo");
  const name = str(formData, "name");
  if (!readerNo || !name) fail("/readers/new", "学号和姓名为必填项");
  try {
    await db.insert(readers).values({
      readerNo, name,
      cardUid: str(formData, "cardUid") || null,
      phone: str(formData, "phone") || null,
      email: str(formData, "email") || null,
      readerType: str(formData, "readerType") || "学生",
      maxBorrowLimit: Number(str(formData, "maxBorrowLimit")) || 5,
    });
  } catch (error) {
    console.error("新增读者失败", error);
    fail("/readers/new", "新增失败：学号或卡号可能重复，请检查后重试");
  }
  revalidateLibrary();
  redirect("/readers?created=1");
}

export async function updateReader(id: number, formData: FormData) {
  const readerNo = str(formData, "readerNo");
  const name = str(formData, "name");
  const editPath = `/readers/${id}/edit`;
  if (!readerNo || !name) fail(editPath, "学号和姓名为必填项");
  try {
    await db.update(readers).set({
      readerNo, name,
      cardUid: str(formData, "cardUid") || null,
      phone: str(formData, "phone") || null,
      email: str(formData, "email") || null,
      readerType: str(formData, "readerType") || "学生",
      maxBorrowLimit: Number(str(formData, "maxBorrowLimit")) || 5,
      status: str(formData, "status") || "正常",
    }).where(eq(readers.id, id));
  } catch (error) {
    console.error("更新读者失败", error);
    fail(editPath, "更新失败：学号或卡号可能重复，请检查后重试");
  }
  revalidateLibrary();
  redirect("/readers?updated=1");
}

export async function deleteReader(formData: FormData) {
  const id = Number(str(formData, "id")) || 0;
  if (id > 0) {
    const [history] = await db.select({ id: borrowRecords.id }).from(borrowRecords)
      .where(eq(borrowRecords.readerId, id)).limit(1);
    if (history) fail("/readers", "该读者已有借阅记录，不能删除");

    const [account] = await db.select({ id: users.id }).from(users)
      .where(eq(users.readerId, id)).limit(1);
    if (account) fail("/readers", "该读者仍有登录账号，请先删除账号或改为标记毕业");

    try {
      await db.delete(readers).where(and(eq(readers.id, id), eq(readers.isDeleted, 0)));
    } catch (error) {
      console.error("删除读者失败", error);
      fail("/readers", "删除失败，请稍后重试");
    }
    revalidateLibrary();
    redirect("/readers?deleted=1");
  }
  redirect("/readers");
}
