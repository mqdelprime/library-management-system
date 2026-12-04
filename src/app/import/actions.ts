"use server";

import { revalidateLibrary } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { eq, like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { bookCopies, books, categories } from "@/lib/db/schema";

type ImportResult = { created: number; copiesAdded: number; skipped: { line: number; reason: string }[] };

// 与 seed-pg.mjs、接口文档示例保持一致；导入只生成这一套前缀。
const BARCODE_PREFIX = "TS2024";

// 条码序号：只统计同一前缀的条码，并按数字而非字符串比较。
// 之前用 max(barcode) 字符串排序，会被 TS2025 系列干扰，生成已存在的 TS2024 号码。
async function nextBarcodeSeq(): Promise<number> {
  const rows = await db
    .select({ max: sql<number | null>`max(right(${bookCopies.barcode}, 6)::int)` })
    .from(bookCopies)
    .where(like(bookCopies.barcode, `${BARCODE_PREFIX}%`));
  return Number(rows[0]?.max ?? 0) + 1;
}

export async function importBooks(formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect("/import?error=请选择 CSV 文件");

  const text = await file.text();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) redirect("/import?error=CSV 文件没有数据行");

  const header = lines[0].split(",").map((h) => h.trim());
  const required = ["isbn", "call_number", "title", "total_copies"];
  if (!required.every((k) => header.includes(k))) {
    redirect(`/import?error=缺少必需列：${required.filter((k) => !header.includes(k)).join(", ")}`);
  }

  const categoryRows = await db.select().from(categories);
  const categoryByCode = new Map(categoryRows.map((c) => [c.clcCode, c.id] as const));
  const result: ImportResult = { created: 0, copiesAdded: 0, skipped: [] };
  let seq = await nextBarcodeSeq();

  // 全部行在一个事务内：单行失败跳过，其余正常提交
  try {
    await db.transaction(async (tx) => {
    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(",").map((c) => c.trim());
      const row: Record<string, string> = {};
      header.forEach((h, idx) => { row[h] = cells[idx] ?? ""; });

      const isbn = row.isbn;
      const title = row.title;
      if (!isbn || !title) { result.skipped.push({ line: i + 1, reason: "ISBN 或书名为空" }); continue; }
      const copies = Number(row.total_copies) || 0;
      if (copies < 1) { result.skipped.push({ line: i + 1, reason: "馆藏册数必须 ≥ 1" }); continue; }

      const [existing] = await tx.select().from(books).where(eq(books.isbn, isbn));
      let bookId: number;

      if (existing) {
        bookId = existing.id;
      } else {
        const catId = categoryByCode.get(row.category_code) ?? null;
        const [inserted] = await tx.insert(books).values({
          isbn,
          callNumber: row.call_number || isbn,
          title,
          author: row.author || null,
          publisher: row.publisher || null,
          publishYear: Number(row.publish_year) || null,
          categoryId: catId,
          totalCopies: 0,
          availableCopies: 0,
          location: row.location || null,
          price: String(Number(row.price) || 0),
          source: row.source || "采购",
          acquisitionDate: row.acquisition_date || null,
        }).returning({ id: books.id });
        bookId = inserted.id;
        result.created++;
      }

      for (let c = 0; c < copies; c++) {
        const barcode = `${BARCODE_PREFIX}${String(seq++).padStart(6, "0")}`;
        await tx.insert(bookCopies).values({
          bookId, barcode,
          copyNumber: `/${(existing?.totalCopies ?? 0) + c + 1}`,
          status: "在架",
          location: row.location || null,
        });
        result.copiesAdded++;
      }
      await tx.update(books)
        .set({
          totalCopies: sql`${books.totalCopies} + ${copies}`,
          availableCopies: sql`${books.availableCopies} + ${copies}`,
        })
        .where(eq(books.id, bookId));
    }
    });
  } catch (error) {
    console.error("新书入库导入失败", error);
    redirect("/import?error=导入失败，请检查 CSV 内容后重试；若反复出现请联系管理员");
  }

  revalidateLibrary();
  const summary = encodeURIComponent(
    `新增书目 ${result.created} 种，新增单册 ${result.copiesAdded} 册，跳过 ${result.skipped.length} 行` +
    (result.skipped.length ? `（第 ${result.skipped.map((s) => s.line).join("、")} 行）` : ""),
  );
  redirect(`/import?done=${summary}`);
}
