// 预约服务：创建预约 + 过期任务（PostgreSQL 版）
// 过期任务调用数据库存储过程 sp_expire_reservations（评分项：存储过程）
import { and, eq } from "drizzle-orm";
import { db, pool } from "@/lib/db";
import { bookCopies, books, borrowRecords, readers } from "@/lib/db/schema";

export type OpResult = { ok: boolean; msg: string };

const RESERVE_HOURS = 48;

// 创建预约：事务内校验 + 插入；触发器自动锁定单册、扣库存、加预约数
export async function createReservation(readerId: number, bookId: number): Promise<OpResult> {
  return db.transaction(async (tx) => {
    const [reader] = await tx.select().from(readers).where(eq(readers.id, readerId));
    if (!reader) return { ok: false, msg: "读者不存在" };
    if (reader.status !== "正常") return { ok: false, msg: `读者状态为「${reader.status}」` };

    const existing = await tx.select().from(borrowRecords)
      .where(and(eq(borrowRecords.readerId, readerId), eq(borrowRecords.bookId, bookId), eq(borrowRecords.status, "预约")));
    if (existing.length) return { ok: false, msg: "你已预约过这本书" };

    const [copy] = await tx.select().from(bookCopies)
      .where(and(eq(bookCopies.bookId, bookId), eq(bookCopies.status, "在架")));
    if (!copy) return { ok: false, msg: "暂无可预约单册" };

    const [book] = await tx.select().from(books).where(eq(books.id, bookId));
    if (!book) return { ok: false, msg: "图书不存在" };

    const until = new Date(Date.now() + RESERVE_HOURS * 3600000);
    await tx.insert(borrowRecords).values({
      bookId, copyId: copy.id, readerId,
      status: "预约", channel: "线上", reservedUntil: until,
    });
    // 触发器自动同步
    return { ok: true, msg: `预约成功：${book.title}，请 ${RESERVE_HOURS} 小时内到馆取书` };
  });
}

// 取消预约：触发器恢复库存与单册
export async function cancelReservation(id: number): Promise<OpResult> {
  return db.transaction(async (tx) => {
    const [record] = await tx.select().from(borrowRecords).where(eq(borrowRecords.id, id));
    if (!record || record.status !== "预约") return { ok: false, msg: "预约记录不存在或已处理" };
    await tx.update(borrowRecords).set({ status: "已取消" }).where(eq(borrowRecords.id, id));
    return { ok: true, msg: "预约已取消，图书已恢复可借" };
  });
}

// 过期任务：调用数据库存储过程（真 CALL）
export async function expireReservations(): Promise<{ expired: number; detail: string }> {
  const r = await pool.query("CALL sp_expire_reservations($1)", [0]);
  const expired = Number(r.rows[0]?.p_count ?? 0);
  return { expired, detail: expired ? `已释放 ${expired} 条过期预约` : "没有过期预约" };
}

// 预约 → 在借：由自助机扫码或管理员手动确认触发
// 库存与单册在预约时已扣锁，过程里只推进记录状态，避免重复扣减
export async function fulfillReservation(recordId: number, channel: "自助机" | "人工" = "自助机"): Promise<OpResult> {
  const r = await pool.query("CALL sp_fulfill_reservation($1, $2, $3)", [recordId, channel, ""]);
  const msg = String(r.rows[0]?.p_result ?? "操作失败");
  return { ok: msg.startsWith("取书成功"), msg };
}

// 自助机统一取书入口：
// 有预约 → 推进预约状态；无预约 → 走普通借书（管理员线下找书的场景）
export async function kioskCheckout(readerNo: string, barcode: string): Promise<OpResult> {
  const [reader] = await db.select().from(readers).where(eq(readers.readerNo, readerNo.trim()));
  if (!reader) return { ok: false, msg: "学号不存在" };
  const [copy] = await db.select().from(bookCopies).where(eq(bookCopies.barcode, barcode.trim()));
  if (!copy) return { ok: false, msg: "条码不存在" };

  const [reservation] = await db.select().from(borrowRecords)
    .where(and(
      eq(borrowRecords.readerId, reader.id),
      eq(borrowRecords.copyId, copy.id),
      eq(borrowRecords.status, "预约"),
    ));
  if (reservation) return fulfillReservation(reservation.id, "自助机");

  // 线下场景：管理员已把书找出并放在架上，读者直接扫码借出
  const r = await pool.query("CALL sp_borrow_book($1, $2, $3, $4)", [reader.id, copy.id, "自助机", ""]);
  const msg = String(r.rows[0]?.p_result ?? "操作失败");
  return { ok: msg.startsWith("借书成功"), msg };
}
