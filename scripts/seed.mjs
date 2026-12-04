// 种子数据：重建测试库（图书 + 单册 + 读者 + 借阅记录）
// 运行：node scripts/seed.mjs
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";

const dbDir = path.join(process.cwd(), "data");
fs.mkdirSync(dbDir, { recursive: true });
const db = new Database(path.join(dbDir, "library.db"));
db.exec(fs.readFileSync(path.join(process.cwd(), "scripts", "schema.sql"), "utf8"));

// 先删视图，再删子表、父表；关闭外键检查以防顺序问题
db.exec("DROP VIEW IF EXISTS v_hot_books; DROP VIEW IF EXISTS v_overdue; DROP VIEW IF EXISTS v_category_stats; DROP VIEW IF EXISTS v_reader_active; DROP TRIGGER IF EXISTS trg_books_ai; DROP TRIGGER IF EXISTS trg_books_ad; DROP TRIGGER IF EXISTS trg_books_au; DROP TABLE IF EXISTS books_fts;");
db.pragma("foreign_keys = OFF");
for (const t of ["borrow_records", "book_copies", "users", "readers", "books", "categories"]) db.exec(`DELETE FROM ${t}`);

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

// 中图法分类：按索书号前缀关联
const categories = [
  ["TP", "工业技术·计算机", "T"],
  ["I", "文学", "I"],
  ["B", "哲学·宗教", "B"],
  ["K", "历史·地理", "K"],
  ["F", "经济", "F"],
  ["O", "数理科学·化学", "O"],
];
const categoryIdByPrefix = new Map();

const insertCategory = db.prepare(`INSERT INTO categories (name, clc_code, description) VALUES (?, ?, ?)`);
const insertBook = db.prepare(`
  INSERT INTO books (isbn, call_number, title, author, publisher, publish_year, location, category_id, total_copies, available_copies, acquisition_date, source)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '2026-12-03', '采购')
`);
const insertCopy = db.prepare(`
  INSERT INTO book_copies (book_id, barcode, copy_number, status, location) VALUES (?, ?, ?, ?, ?)
`);
const insertReader = db.prepare(`
  INSERT INTO readers (reader_no, name, phone, reader_type) VALUES (?, ?, ?, ?)
`);
// 直接插入在借记录：手动同步单册状态与库存（不走触发器，因为触发器针对应用层的 INSERT）
const insertBorrow = db.prepare(`
  INSERT INTO borrow_records (book_id, copy_id, reader_id, borrow_date, due_date, status, channel)
  VALUES (?, ?, ?, ?, ?, '在借', ?)
`);

const seed = db.transaction(() => {
  // 先建分类，取回 id 备用；categories = [前缀, 名称]
  for (const c of categories) {
    const info = insertCategory.run(c[1], c[0], `${c[1]} 类图书`);
    categoryIdByPrefix.set(c[0], Number(info.lastInsertRowid));
  }
  const bookIds = [];
  for (const r of bookRows) {
    const prefix = r[1].replace(/[0-9.].*$/, ""); // 从索书号提取中图法前缀，如 TP311.13/W001 -> TP
    const categoryId = categoryIdByPrefix.get(prefix) ?? null;
    // r = [isbn, call, title, author, pub, year, location, total, available]
    const info = insertBook.run(r[0], r[1], r[2], r[3], r[4], r[5], r[6], categoryId, r[7], r[8]);
    bookIds.push(Number(info.lastInsertRowid));
  }
  // 为每本书生成单册：条码 TS2024 + 6 位序号；借出的册数 = total - available
  let seq = 1;
  const borrowedCopies = []; // {bookId, copyId, readerIdx, due}
  bookIds.forEach((bookId, i) => {
    const total = bookRows[i][7];
    const available = bookRows[i][8];
    for (let c = 1; c <= total; c++) {
      const barcode = `TS2024${String(seq++).padStart(6, "0")}`;
      const isBorrowed = c > available;
      const info = insertCopy.run(bookId, barcode, `/${c}`, isBorrowed ? "借出" : "在架", bookRows[i][6]);
      if (isBorrowed) borrowedCopies.push({ bookId, copyId: Number(info.lastInsertRowid) });
    }
  });
  // 插入读者，取实际自增 id（AUTOINCREMENT 不会因 DELETE 重置，不能用 1..N 假设）
  const readerIds = readerRows.map((r) => Number(insertReader.run(...r).lastInsertRowid));

  // 把借出的册分配给读者：大部分正常，第一条故意逾期
  // 注意：种子数据自己维护库存/单册状态，所以临时关闭触发器，
  // 否则触发器会对种子 INSERT 再扣一次库存（触发器不区分数据来源）。
  const today = new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  const plusDays = (n) => fmt(new Date(today.getTime() + n * 86400000));
  db.exec("DROP TRIGGER IF EXISTS trg_after_borrow_insert; DROP TRIGGER IF EXISTS trg_after_return;");
  borrowedCopies.forEach((bc, idx) => {
    const readerIdx = idx % readerIds.length;
    const due = idx === 0 ? plusDays(-5) : plusDays(20);
    insertBorrow.run(bc.bookId, bc.copyId, readerIds[readerIdx], plusDays(-25), due, idx < 5 ? "人工" : "线上");
  });
  // 历史借阅计入 borrow_count（触发器关闭期间需手动补）
  db.exec("UPDATE books SET borrow_count = (SELECT count(*) FROM borrow_records WHERE book_id = books.id AND status IN ('在借','已还'))");
  // 账号：管理员 1 个 + 读者账号（学号即账号，初始密码 123456 的加盐哈希）
  const makeHash = (pwd) => { const s = randomBytes(16).toString("hex"); return `${s}:${createHash("sha256").update(`${s}:${pwd}`).digest("hex")}`; };
  const insertUser = db.prepare("INSERT INTO users (username, password_hash, role, reader_id) VALUES (?, ?, ?, ?)");
  insertUser.run("admin", makeHash("admin123"), "管理员", null);
  readerIds.forEach((rid, i) => insertUser.run(readerRows[i][0], makeHash("123456"), "读者", rid));
  // 从唯一来源 schema.sql 重新加载触发器（全幂等），避免两处定义不同步
  db.exec(fs.readFileSync(path.join(process.cwd(), "scripts", "schema.sql"), "utf8"));
  // 回填 FTS5 索引（建表时还没有书，索引为空）
  db.exec(`INSERT INTO books_fts(rowid, title, author, publisher, call_number, isbn)
           SELECT id, title, author, publisher, call_number, isbn FROM books`);

  // 一条未过期预约（48 小时后到期），让预约页有演示内容
  const freeCopy = db.prepare("SELECT id, book_id FROM book_copies WHERE status='在架' LIMIT 1").get();
  if (freeCopy) {
    const until = new Date(Date.now() + 48 * 3600000).toISOString();
    db.prepare("INSERT INTO borrow_records (book_id, copy_id, reader_id, status, channel, reserved_until) VALUES (?, ?, ?, '预约', '线上', ?)")
      .run(freeCopy.book_id, freeCopy.id, readerIds[2], until);
    db.prepare("UPDATE book_copies SET status='预约锁定' WHERE id=?").run(freeCopy.id);
    db.prepare("UPDATE books SET available_copies=available_copies-1, reserve_count=reserve_count+1 WHERE id=?").run(freeCopy.book_id);
  }

  // 借出数由种子数据直接设定，触发器会在后续应用操作时维护
});
seed();

const stats = {
  books: db.prepare("SELECT count(*) c FROM books").get().c,
  copies: db.prepare("SELECT count(*) c FROM book_copies").get().c,
  readers: db.prepare("SELECT count(*) c FROM readers").get().c,
  borrows: db.prepare("SELECT count(*) c FROM borrow_records").get().c,
  categories: db.prepare("SELECT count(*) c FROM categories").get().c,
  users: db.prepare("SELECT count(*) c FROM users").get().c,
};
console.log("种子数据完成：", stats);
db.close();
