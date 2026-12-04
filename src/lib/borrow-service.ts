// 借还业务核心：网页 Server Actions 与自助机 API 共用
// PostgreSQL 版：借书/还书通过 CALL 调用数据库存储过程（评分项：存储过程）
import { and, eq } from "drizzle-orm";
import { pool, db } from "@/lib/db";
import { bookCopies, borrowRecords, readers } from "@/lib/db/schema";

export type OpResult = { ok: boolean; msg: string };

// 借书（网页表单）：调用存储过程 sp_borrow_book，触发器同步库存与单册状态
export async function borrowByCopyId(readerId: number, copyId: number): Promise<OpResult> {
  const r = await pool.query("CALL sp_borrow_book($1, $2, $3, $4)", [readerId, copyId, "人工", ""]);
  const msg = String(r.rows[0]?.p_result ?? "操作失败");
  return { ok: msg.startsWith("借书成功"), msg };
}

// 按条码借书（自助机）：同一存储过程，先按条码/学号解析 id
export async function borrowByBarcode(readerNo: string, barcode: string): Promise<OpResult> {
  const [reader] = await db.select().from(readers).where(eq(readers.readerNo, readerNo));
  const [copy] = await db.select().from(bookCopies).where(eq(bookCopies.barcode, barcode));
  if (!reader) return { ok: false, msg: "学号不存在" };
  if (!copy) return { ok: false, msg: "条码不存在" };
  const r = await pool.query("CALL sp_borrow_book($1, $2, $3, $4)", [reader.id, copy.id, "自助机", ""]);
  const msg = String(r.rows[0]?.p_result ?? "操作失败");
  return { ok: msg.startsWith("借书成功"), msg };
}

// 还书（网页）：调用存储过程 sp_return_book
export async function returnById(id: number): Promise<OpResult> {
  const r = await pool.query("CALL sp_return_book($1, $2)", [id, ""]);
  const msg = String(r.rows[0]?.p_result ?? "操作失败");
  return { ok: msg.startsWith("还书成功"), msg };
}

// 按条码还书（自助机）
export async function returnByBarcode(barcode: string): Promise<OpResult> {
  const [copy] = await db.select().from(bookCopies).where(eq(bookCopies.barcode, barcode));
  if (!copy) return { ok: false, msg: "条码不存在" };
  const [rec] = await db.select().from(borrowRecords)
    .where(and(eq(borrowRecords.copyId, copy.id), eq(borrowRecords.status, "在借")));
  if (!rec) return { ok: false, msg: "该单册当前没有在借记录" };
  return returnById(rec.id);
}
