// 缓存查询层：所有只读数据查询集中于此，用 "use cache" 让结果进入静态壳
// 这样 Link 预取时能连数据一起拿到，菜单切换无需等服务器现查
// 注意：缓存函数不能读 cookies/headers/searchParams，这些由调用方作为参数传入
"use cache";

import { cacheTag } from "next/cache";
import { and, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { db, pool } from "@/lib/db";
import { bookCopies, books, borrowRecords, categories, readers, users } from "@/lib/db/schema";

// 所有查询共用一个标签，写操作里 revalidateTag("library-data", "max") 即可整体刷新
function tagData() {
  cacheTag("library-data");
}

// 首页统计
export async function getHomeStats() {
  tagData();
  const [row] = await db.select({
    titles: sql<number>`count(*)`,
    copies: sql<number>`coalesce(sum(${books.totalCopies}), 0)`,
    available: sql<number>`coalesce(sum(${books.availableCopies}), 0)`,
  }).from(books);
  return row;
}

// 构造图书筛选条件；返回 null 表示关键词没有任何命中，调用方直接给空结果。
async function buildBookConditions(keyword: string, category: string): Promise<SQL[] | null> {
  const categoryId = Number(category);
  const hasCategory = Number.isInteger(categoryId) && categoryId > 0;
  const conditions: SQL[] = [];

  if (hasCategory) conditions.push(eq(books.categoryId, categoryId));

  if (keyword) {
    // simple 配置把中文整串当成一个词元（如「数学分析」只存 '数学分析':1），
    // 所以搜子串「数学」全文索引必然落空。这里必须用 LIKE 兜底，不能一落空就返回空列表。
    const hits = await pool.query(
      "SELECT id FROM books WHERE search_vector @@ plainto_tsquery('simple', $1) ORDER BY id",
      [keyword],
    );
    const ids = new Set<number>(hits.rows.map((h: { id: number }) => h.id));

    // 转义 LIKE 通配符，避免用户输入 % 或 _ 时变成通配匹配
    const escaped = keyword.replace(/[%_\\]/g, (ch) => `\\${ch}`);
    const pattern = `%${escaped}%`;
    const likeRows = await db.select({ id: books.id }).from(books).where(
      or(
        sql`${books.title} LIKE ${pattern} ESCAPE '\\'`,
        sql`${books.author} LIKE ${pattern} ESCAPE '\\'`,
        sql`${books.isbn} LIKE ${pattern} ESCAPE '\\'`,
        sql`${books.callNumber} LIKE ${pattern} ESCAPE '\\'`,
      ),
    );
    likeRows.forEach((r) => ids.add(r.id));

    if (!ids.size) return null;
    conditions.push(inArray(books.id, [...ids]));
  }
  return conditions;
}

// 图书列表（读者检索页用，保持返回数组）
export async function getBooks(keyword = "", category = "") {
  tagData();
  const conditions = await buildBookConditions(keyword, category);
  if (conditions === null) return [];
  if (conditions.length) {
    return await db.select().from(books).where(and(...conditions)).orderBy(desc(books.id));
  }
  return await db.select().from(books).orderBy(desc(books.id));
}

// 图书管理页分页：同一套筛选条件，返回总数与当前页数据。
export async function getBooksPage(keyword = "", category = "", page = 1, pageSize = 20) {
  tagData();
  const conditions = await buildBookConditions(keyword, category);
  if (conditions === null) return { rows: [], total: 0, page: 1, totalPages: 1 };

  const where = conditions.length ? and(...conditions) : undefined;
  const [stat] = await db.select({ count: sql<number>`count(*)::int` }).from(books).where(where);
  const total = stat?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const rows = await db.select().from(books).where(where)
    .orderBy(desc(books.id)).limit(pageSize).offset((current - 1) * pageSize);
  return { rows, total, page: current, totalPages };
}

// 中图分类列表（图书管理页筛选下拉）
export async function getCategories() {
  tagData();
  return await db.select({
    id: categories.id,
    name: categories.name,
    clcCode: categories.clcCode,
  }).from(categories).orderBy(categories.id);
}

// 读者列表
export async function getReaders(keyword = "") {
  tagData();
  if (!keyword) return await db.select().from(readers).orderBy(desc(readers.id));
  return await db.select().from(readers).where(
    or(like(readers.readerNo, `%${keyword}%`), like(readers.name, `%${keyword}%`)),
  ).orderBy(desc(readers.id));
}

// 借阅记录（含关联表）
export async function getBorrowRecords() {
  tagData();
  return await db.select({
    id: borrowRecords.id,
    status: borrowRecords.status,
    borrowDate: borrowRecords.borrowDate,
    dueDate: borrowRecords.dueDate,
    returnDate: borrowRecords.returnDate,
    readerName: readers.name,
    readerNo: readers.readerNo,
    bookTitle: books.title,
    barcode: bookCopies.barcode,
    copyNumber: bookCopies.copyNumber,
    overdue: sql<number>`CASE WHEN ${borrowRecords.status} = '在借' AND ${borrowRecords.dueDate} < CURRENT_DATE THEN 1 ELSE 0 END`,
  }).from(borrowRecords)
    .innerJoin(readers, eq(borrowRecords.readerId, readers.id))
    .innerJoin(books, eq(borrowRecords.bookId, books.id))
    .innerJoin(bookCopies, eq(borrowRecords.copyId, bookCopies.id))
    .orderBy(desc(borrowRecords.id));
}

// 借书表单数据
export async function getBorrowFormData() {
  tagData();
  const readerRows = await db.select().from(readers).where(eq(readers.status, "正常")).orderBy(readers.id);
  const copyRows = await db.select({
    id: bookCopies.id, barcode: bookCopies.barcode, copyNumber: bookCopies.copyNumber,
    title: books.title, callNumber: books.callNumber,
  }).from(bookCopies)
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(eq(bookCopies.status, "在架"))
    .orderBy(books.title);
  return { readerRows, copyRows };
}

// 预约页数据
export async function getReserveData() {
  tagData();
  const readerRows = await db.select().from(readers).where(eq(readers.status, "正常")).orderBy(readers.id);
  const bookRows = await db.select().from(books).where(eq(books.isDeleted, 0)).orderBy(books.title);
  const records = await db.select({
    id: borrowRecords.id, status: borrowRecords.status, reservedUntil: borrowRecords.reservedUntil,
    readerName: readers.name, readerNo: readers.readerNo, bookTitle: books.title,
    location: books.location, barcode: bookCopies.barcode,
    expired: sql<boolean>`case when ${borrowRecords.reservedUntil} < now() then true else false end`,
  }).from(borrowRecords)
    .innerJoin(readers, eq(borrowRecords.readerId, readers.id))
    .innerJoin(books, eq(borrowRecords.bookId, books.id))
    .innerJoin(bookCopies, eq(borrowRecords.copyId, bookCopies.id))
    .where(eq(borrowRecords.status, "预约"))
    .orderBy(borrowRecords.id);
  return { readerRows, bookRows, records };
}

// 统计报表（读四个视图）
export async function getStats() {
  tagData();
  const hot = (await pool.query("SELECT * FROM v_hot_books LIMIT 8")).rows;
  const categories = (await pool.query("SELECT * FROM v_category_stats ORDER BY title_count DESC")).rows;
  const activeReaders = (await pool.query("SELECT * FROM v_reader_active LIMIT 6")).rows;
  const overdue = (await pool.query("SELECT * FROM v_overdue")).rows;
  return { hot, categories, activeReaders, overdue };
}

// 账号列表
export async function getAccounts() {
  tagData();
  return await db.select({
    id: users.id, username: users.username, role: users.role, createdAt: users.createdAt,
  }).from(users).orderBy(users.id);
}

// 单条图书/读者（编辑删除页）
export async function getBookById(id: number) {
  tagData();
  const [book] = await db.select().from(books).where(eq(books.id, id));
  return book ?? null;
}
export async function getReaderById(id: number) {
  tagData();
  const [reader] = await db.select().from(readers).where(eq(readers.id, id));
  return reader ?? null;
}
