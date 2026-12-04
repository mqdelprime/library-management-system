"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { borrowByCopyId, returnById } from "@/lib/borrow-service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

// 纵深防御：即使有人绕过 middleware 直接调用动作，也不能用读者身份办人工借书。
async function requireAdmin() {
  const user = await getSessionUser();
  if (user?.role !== "管理员") redirect("/catalog");
}

export async function borrowBook(formData: FormData) {
  await requireAdmin();
  const readerId = Number(str(formData, "readerId")) || 0;
  const copyId = Number(str(formData, "copyId")) || 0;
  const result = await borrowByCopyId(readerId, copyId);
  if (result.ok) {
    revalidateLibrary();
    redirect("/borrow?borrowed=1");
  }
  redirect(`/borrow/new?error=${encodeURIComponent(result.msg)}`);
}

export async function returnBook(formData: FormData) {
  await requireAdmin();
  const id = Number(str(formData, "id")) || 0;
  const result = await returnById(id);
  if (result.ok) {
    revalidateLibrary();
    redirect("/borrow?returned=1");
  }
  redirect(`/borrow?error=${encodeURIComponent(result.msg)}`);
}
