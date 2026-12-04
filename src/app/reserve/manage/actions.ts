"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import {
  cancelReservation, createReservation, expireReservations, fulfillReservation,
} from "@/lib/reservation-service";

function str(fd: FormData, k: string): string { return String(fd.get(k) ?? "").trim(); }

export async function reserveBook(fd: FormData) {
  const result = await createReservation(Number(str(fd, "readerId")) || 0, Number(str(fd, "bookId")) || 0);
  revalidateLibrary();
  redirect(`/reserve/manage?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.msg)}`);
}

export async function cancelReserve(fd: FormData) {
  const result = await cancelReservation(Number(str(fd, "id")) || 0);
  revalidateLibrary();
  redirect(`/reserve/manage?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.msg)}`);
}

// 管理员手动确认取书：预约 → 在借（应对自助机故障等意外）
export async function fulfillReserve(fd: FormData) {
  const result = await fulfillReservation(Number(str(fd, "id")) || 0, "人工");
  revalidateLibrary();
  redirect(`/reserve/manage?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.msg)}`);
}

export async function runExpireCheck() {
  const result = await expireReservations();
  revalidateLibrary();
  redirect(`/reserve/manage?expire=${encodeURIComponent(result.detail)}`);
}
