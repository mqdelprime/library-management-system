"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { generateReaderAccounts, resetReaderPassword } from "@/lib/account-service";

export async function generateAccounts() {
  const result = await generateReaderAccounts();
  revalidateLibrary();
  redirect(`/accounts?done=${encodeURIComponent(result.detail)}`);
}

export async function resetPassword(formData: FormData) {
  const id = Number(String(formData.get("id") ?? "")) || 0;
  const ok = await resetReaderPassword(id);
  revalidateLibrary();
  redirect(`/accounts?${ok ? "reset=1" : "error=" + encodeURIComponent("账号不存在")}`);
}
