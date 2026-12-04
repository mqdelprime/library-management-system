// 条码序号生成：导入与单本新增共用，避免两套算法再次分叉。
import { like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies } from "@/lib/db/schema";

// 与 seed-pg.mjs、接口文档示例一致；批量种子用 TS2025，不能混用。
export const BARCODE_PREFIX = "TS2024";

// 只统计同前缀条码，并按数字而非字符串比较。
// max(barcode) 会被 TS2025 系列干扰，生成已存在的 TS2024 号码。
export async function nextBarcodeSeq(): Promise<number> {
  const rows = await db
    .select({ max: sql<number | null>`max(right(${bookCopies.barcode}, 6)::int)` })
    .from(bookCopies)
    .where(like(bookCopies.barcode, `${BARCODE_PREFIX}%`));
  return Number(rows[0]?.max ?? 0) + 1;
}
