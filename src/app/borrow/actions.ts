"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { borrowByCopyId, returnById } from "@/lib/borrow-service";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function borrowBook(formData: FormData) {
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
  const id = Number(str(formData, "id")) || 0;
  const result = await returnById(id);
  if (result.ok) {
    revalidateLibrary();
    redirect("/borrow?returned=1");
  }
  redirect(`/borrow?error=${encodeURIComponent(result.msg)}`);
}
