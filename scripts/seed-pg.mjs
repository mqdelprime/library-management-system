// 种子数据（PostgreSQL 版）：重建演示库
// 运行：node scripts/seed-pg.mjs
import pg from "pg";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/library_db" });
await client.connect();

// 重建表结构
await client.query(fs.readFileSync(path.join(process.cwd(), "scripts", "schema-pg.sql"), "utf8"));

const bookRows = [
  ["9787111213826", "TP311.13/W001", "深入理解计算机系统", "Randal E. Bryant", "机械工业出版社", 2019, "三楼A区", 3, 2],
  ["9787115428028", "TP311.13/W002", "算法导论", "Thomas H. Cormen", "人民邮电出版社", 2013, "三楼A区", 2, 1],
  ["9787115271460", "TP312/W003", "Effective Java", "Joshua Bloch", "机械工业出版社", 2018, "三楼B区", 4, 3],
  ["9787115542841", "TP312/W004", "Java核心技术 卷I", "Cay S. Horstmann", "机械工业出版社", 2020, "三楼B区", 2, 2],
  ["9787111636704", "TP311.5/W005", "重构：改善既有代码的设计", "Martin Fowler", "人民邮电出版社", 2019, "三楼C区", 2, 0],
  ["9787115439784", "TP311.5/W006", "设计模式：可复用面向对象软件的基础", "Erich Gamma", "机械工业出版社", 2017, "三楼C区", 3, 1],
  ["9787020002207", "I247.5/W007", "红楼梦", "曹雪芹", "人民文学出版社", 1996, "二楼文学区", 5, 4],
  ["9787020008729", "I247.5/W008", "平凡的世界", "路遥", "人民文学出版社", 2005, "二楼文学区", 3, 2],
  ["9787108013932", "B084/W009", "论语译注", "杨伯峻", "中华书局", 2006, "一楼哲学区", 2, 1],
  ["9787100043854", "K825.4/W010", "毛泽东传", "罗斯·特里尔", "中国人民大学出版社", 2013, "一楼历史区", 2, 2],
  ["9787544274471", "F272/W011", "管理学", "斯蒂芬·罗宾斯", "中国人民大学出版社", 2018, "四楼经济区", 3, 3],
  ["9787300170172", "O174/W012", "数学分析", "华东师范大学数学系", "高等教育出版社", 2010, "四楼数理区", 4, 1],
];
const readerRows = [
  ["2024010001", "张三", "13800000001", "学生"],
  ["2024010002", "李四", "13800000002", "学生"],
  ["2024010003", "王五", "13800000003", "学生"],
  ["2024010004", "赵六", "13800000004", "学生"],
  ["2023010001", "陈老师", "13800000011", "教师"],
];
const categories = [["TP","工业技术·计算机"],["I","文学"],["B","哲学·宗教"],["K","历史·地理"],["F","经济"],["O","数理科学·化学"]];

const makeHash = (pwd) => { const s = randomBytes(16).toString("hex"); return `${s}:${createHash("sha256").update(`${s}:${pwd}`).digest("hex")}`; };
const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

await client.query("BEGIN");
try {
  const catIds = new Map();
  for (const [code, name] of categories) {
    const r = await client.query("INSERT INTO categories(name, clc_code, description) VALUES ($1,$2,$3) RETURNING id", [name, code, `${name}类图书`]);
    catIds.set(code, r.rows[0].id);
  }

  const bookIds = [];
  for (const r of bookRows) {
    const prefix = r[1].replace(/[0-9.].*$/, "");
    const res = await client.query(
      `INSERT INTO books(isbn,call_number,title,author,publisher,publish_year,location,category_id,total_copies,available_copies,acquisition_date,source)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      // available 先设满额，后面插入在借记录时由触发器自然扣减（真实走一遍触发器）
      [r[0], r[1], r[2], r[3], r[4], r[5], r[6], catIds.get(prefix) ?? null, r[7], r[7], "2026-12-03", "采购"],
    );
    bookIds.push(res.rows[0].id);
  }

  let seq = 1;
  const borrowedCopies = [];
  for (let i = 0; i < bookIds.length; i++) {
    const total = bookRows[i][7], available = bookRows[i][8];
    for (let c = 1; c <= total; c++) {
      const barcode = `TS2024${String(seq++).padStart(6, "0")}`;
      const borrowed = c > available;
      // 全部先设为"在架"，插入借阅记录时触发器自动改为"借出"
      const res = await client.query(
        "INSERT INTO book_copies(book_id,barcode,copy_number,status,location) VALUES ($1,$2,$3,'在架',$4) RETURNING id",
        [bookIds[i], barcode, `/${c}`, bookRows[i][6]],
      );
      if (borrowed) borrowedCopies.push({ bookId: bookIds[i], copyId: res.rows[0].id });
    }
  }

  const readerIds = [];
  for (const r of readerRows) {
    const res = await client.query("INSERT INTO readers(reader_no,name,phone,reader_type) VALUES ($1,$2,$3,$4) RETURNING id", r);
    readerIds.push(res.rows[0].id);
  }

  // 历史借阅：调用触发器同步前的状态由种子直接设定；borrow_count 单独回填
  for (let i = 0; i < borrowedCopies.length; i++) {
    const bc = borrowedCopies[i];
    const due = i === 0 ? plusDays(-5) : plusDays(20);
    await client.query(
      `INSERT INTO borrow_records(book_id,copy_id,reader_id,borrow_date,due_date,status,channel)
       VALUES ($1,$2,$3,$4,$5,'在借',$6)`,
      [bc.bookId, bc.copyId, readerIds[i % readerIds.length], plusDays(-25), due, i < 5 ? "人工" : "线上"],
    );
  }
  // 种子插入触发了触发器（库存已扣），这里只补 borrow_count
  await client.query("UPDATE books SET borrow_count = (SELECT count(*) FROM borrow_records WHERE book_id = books.id AND status IN ('在借','已还'))");

  // 账号
  await client.query("INSERT INTO users(username,password_hash,role,reader_id) VALUES ($1,$2,'管理员',NULL)", ["admin", makeHash("admin123")]);
  readerIds.forEach((rid, i) => client.query("INSERT INTO users(username,password_hash,role,reader_id) VALUES ($1,$2,'读者',$3)", [readerRows[i][0], makeHash("123456"), rid]));

  // 一条未过期预约
  const free = await client.query("SELECT id,book_id FROM book_copies WHERE status='在架' LIMIT 1");
  if (free.rows[0]) {
    const until = new Date(Date.now() + 48 * 3600000).toISOString();
    await client.query("INSERT INTO borrow_records(book_id,copy_id,reader_id,status,channel,reserved_until) VALUES ($1,$2,$3,'预约','线上',$4)", [free.rows[0].book_id, free.rows[0].id, readerIds[2], until]);
  }
  await client.query("COMMIT");

  const stats = await client.query("SELECT (SELECT count(*) FROM books) books, (SELECT count(*) FROM book_copies) copies, (SELECT count(*) FROM readers) readers, (SELECT count(*) FROM borrow_records) borrows, (SELECT count(*) FROM categories) categories, (SELECT count(*) FROM users) users");
  console.log("种子数据完成：", stats.rows[0]);
} catch (e) {
  await client.query("ROLLBACK");
  console.error("种子失败：", e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
