import { sql } from "drizzle-orm";
import { date, integer, numeric, pgTable, serial, text, timestamp, varchar, customType } from "drizzle-orm/pg-core";

// tsvector 自定义类型（PostgreSQL 全文搜索）
const tsvector = customType<{ data: string }>({ dataType() { return "tsvector"; } });

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  clcCode: varchar("clc_code", { length: 10 }).notNull(),
  description: text("description"),
});

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  isbn: varchar("isbn", { length: 32 }).notNull().unique(),
  callNumber: varchar("call_number", { length: 50 }).notNull().unique(),
  title: varchar("title", { length: 200 }).notNull(),
  author: varchar("author", { length: 150 }),
  publisher: varchar("publisher", { length: 150 }),
  publishYear: integer("publish_year"),
  categoryId: integer("category_id").references(() => categories.id),
  totalCopies: integer("total_copies").notNull().default(0),
  availableCopies: integer("available_copies").notNull().default(0),
  borrowCount: integer("borrow_count").notNull().default(0),
  viewCount: integer("view_count").notNull().default(0),
  reserveCount: integer("reserve_count").notNull().default(0),
  location: varchar("location", { length: 100 }),
  acquisitionDate: date("acquisition_date"),
  source: varchar("source", { length: 20 }).notNull().default("采购"),
  price: numeric("price", { precision: 10, scale: 2 }),
  isDeleted: integer("is_deleted").notNull().default(0),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  searchVector: tsvector("search_vector"),
});

export const bookCopies = pgTable("book_copies", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").notNull().references(() => books.id),
  barcode: varchar("barcode", { length: 30 }).notNull().unique(),
  copyNumber: varchar("copy_number", { length: 20 }),
  status: varchar("status", { length: 20 }).notNull().default("在架"),
  location: varchar("location", { length: 100 }),
});

export const readers = pgTable("readers", {
  id: serial("id").primaryKey(),
  readerNo: varchar("reader_no", { length: 30 }).notNull().unique(),
  cardUid: varchar("card_uid", { length: 50 }).unique(),
  name: varchar("name", { length: 80 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  email: varchar("email", { length: 120 }),
  readerType: varchar("reader_type", { length: 10 }).notNull().default("学生"),
  maxBorrowLimit: integer("max_borrow_limit").notNull().default(5),
  status: varchar("status", { length: 10 }).notNull().default("正常"),
  isDeleted: integer("is_deleted").notNull().default(0),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const borrowRecords = pgTable("borrow_records", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").notNull().references(() => books.id),
  copyId: integer("copy_id").notNull().references(() => bookCopies.id),
  readerId: integer("reader_id").notNull().references(() => readers.id),
  borrowDate: date("borrow_date"),
  dueDate: date("due_date"),
  returnDate: date("return_date"),
  status: varchar("status", { length: 10 }).notNull().default("预约"),
  channel: varchar("channel", { length: 10 }).notNull().default("人工"),
  renewCount: integer("renew_count").notNull().default(0),
  finePaid: integer("fine_paid").notNull().default(0),
  reservedUntil: timestamp("reserved_until"),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 10 }).notNull().default("读者"),
  readerId: integer("reader_id").references(() => readers.id),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type Book = typeof books.$inferSelect;
export type NewBook = typeof books.$inferInsert;
export type Reader = typeof readers.$inferSelect;
export type BookCopy = typeof bookCopies.$inferSelect;
export type BorrowRecord = typeof borrowRecords.$inferSelect;
