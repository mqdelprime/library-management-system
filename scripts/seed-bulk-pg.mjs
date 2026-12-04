// 批量灌入演示数据：150 种图书 / 500+ 单册 / 120 位读者 / 420 条借阅流水
// 幂等：检测到 979 开头的种子 ISBN 已存在时直接退出，不会重复插入
// 用法：node scripts/seed-bulk-pg.mjs
import pg from "pg";
import { createHash, randomBytes } from "node:crypto";
import { allSeedBooks, SURNAMES, GIVEN, rng, pick } from "./bulk-data.mjs";

const { Pool } = pg;
const connectionString =
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/library_db";
const pool = new Pool({ connectionString, max: 1 });
const client = await pool.connect();
const random = rng();

const ymd = (d) => d.toISOString().slice(0, 10);
const addDays = (base, days) => new Date(base.getTime() + days * 86400000);
const daysAgo = (n) => addDays(new Date(), -n);

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(`${salt}:${password}`).digest("hex");
  return `${salt}:${hash}`;
}

try {
  const existing = await client.query("SELECT count(*)::int n FROM books WHERE isbn LIKE '979%'");
  if (existing.rows[0].n > 0) {
    console.log(`种子数据已存在（${existing.rows[0].n} 种 979 开头书目），跳过灌入。`);
    process.exit(0);
  }

  await client.query("BEGIN");

  // 分类映射
  const catRows = await client.query("SELECT id, clc_code FROM categories");
  const catIdByCode = new Map(catRows.rows.map((r) => [r.clc_code, r.id]));

  // 1) 图书 + 单册
  const books = allSeedBooks();
  let barcodeSeq = 1;
  const maxBarcode = await client.query("SELECT max(barcode) b FROM book_copies");
  if (maxBarcode.rows[0].b) {
    barcodeSeq = Number(String(maxBarcode.rows[0].b).slice(-6)) + 1;
  }
  let copyCount = 0;
  const copyIds = [];

  for (const b of books) {
    const ins = await client.query(
      `INSERT INTO books (isbn, call_number, title, author, publisher, publish_year,
        category_id, total_copies, available_copies, borrow_count, view_count, reserve_count,
        location, acquisition_date, source, price)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,0,0,0,$9,$10,'采购',$11)
       RETURNING id`,
      [b.isbn, b.callNumber, b.title, b.author, b.publisher, b.publishYear,
        catIdByCode.get(b.category.code), b.copies, b.category.location,
        ymd(daysAgo(30 + Math.floor(random() * 300))), b.price],
    );
    const bookId = ins.rows[0].id;
    for (let c = 1; c <= b.copies; c++) {
      const barcode = `TS2025${String(barcodeSeq++).padStart(6, "0")}`;
      const cp = await client.query(
        `INSERT INTO book_copies (book_id, barcode, copy_number, status, location)
         VALUES ($1,$2,$3,'在架',$4) RETURNING id`,
        [bookId, barcode, `/${c}`, b.category.location],
      );
      copyIds.push({ id: cp.rows[0].id, bookId });
      copyCount++;
    }
  }

  // 2) 读者 + 账号
  const readerIds = [];
  const normalReaderIds = [];
  const passwordHash = hashPassword("123456");
  for (let i = 0; i < 120; i++) {
    const readerNo = `20251${String(10000 + i).slice(-5)}`;
    const isTeacher = i >= 100;
    const status = i > 0 && i % 37 === 0 ? "挂失" : "正常";
    const name = `${pick(SURNAMES, i)}${pick(GIVEN, i * 7 + 3)}`;
    const r = await client.query(
      `INSERT INTO readers (reader_no, card_uid, name, phone, email, reader_type,
        max_borrow_limit, status, is_deleted)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0) RETURNING id`,
      [readerNo, `IC2025${String(200000 + i)}`, name,
        `138${String(10000000 + i * 7919).slice(-8)}`, `reader${i + 1}@library.edu.cn`,
        isTeacher ? "教师" : "学生", isTeacher ? 10 : 5, status],
    );
    const id = r.rows[0].id;
    readerIds.push(id);
    if (status === "正常") normalReaderIds.push(id);
    await client.query(
      `INSERT INTO users (username, password_hash, role, reader_id) VALUES ($1,$2,'读者',$3)`,
      [readerNo, passwordHash, id],
    );
  }

  // 3) 借阅流水：先插入「在借/预约」再由触发器调整库存，最后更新为已还/已取消
  //    这样 borrow_count、available_copies、单册 status 全部由数据库触发器维护
  const shuffled = [...copyIds].sort(() => random() - 0.5);
  const statuses = [
    ...Array(170).fill("已还"),
    ...Array(180).fill("在借"),
    ...Array(45).fill("预约"),
    ...Array(25).fill("已取消"),
  ];
  const channels = ["人工", "线上", "自助机"];
  let used = 0;

  for (let k = 0; k < statuses.length; k++) {
    const cp = shuffled[k];
    const readerId = pick(normalReaderIds, Math.floor(random() * normalReaderIds.length));
    const target = statuses[k];
    const initialStatus = target === "已还" ? "在借" : target === "已取消" ? "预约" : target;
    const borrowDay = daysAgo(1 + Math.floor(random() * (target === "已还" ? 380 : 50)));
    const dueDay = addDays(borrowDay, 30);
    const reservedUntil = target === "预约" || target === "已取消"
      ? addDays(new Date(), random() * 2 - 0.2)
      : null;

    const ins = await client.query(
      `INSERT INTO borrow_records (book_id, copy_id, reader_id, borrow_date, due_date,
        return_date, status, channel, renew_count, fine_paid, reserved_until)
       VALUES ($1,$2,$3,$4,$5,NULL,$6,$7,$8,0,$9) RETURNING id`,
      [cp.bookId, cp.id, readerId, ymd(borrowDay), ymd(dueDay), initialStatus,
        pick(channels, k), k % 3, reservedUntil],
    );

    if (target === "已还") {
      const returnDay = addDays(borrowDay, 1 + Math.floor(random() * 25));
      await client.query(
        `UPDATE borrow_records SET status='已还', return_date=$1 WHERE id=$2`,
        [ymd(returnDay), ins.rows[0].id],
      );
    } else if (target === "已取消") {
      await client.query(`UPDATE borrow_records SET status='已取消' WHERE id=$1`, [ins.rows[0].id]);
    }
    used++;
  }

  await client.query("COMMIT");

  const summary = await client.query(`
    SELECT (SELECT count(*) FROM books)::int books,
           (SELECT count(*) FROM book_copies)::int copies,
           (SELECT count(*) FROM readers)::int readers,
           (SELECT count(*) FROM users)::int users,
           (SELECT count(*) FROM borrow_records)::int records
  `);
  console.log("批量数据灌入完成：", summary.rows[0]);
  console.log(`本次新增 ${books.length} 种图书 / ${copyCount} 册单册 / 120 位读者 / ${used} 条借阅记录`);
} catch (err) {
  await client.query("ROLLBACK");
  console.error("灌入失败，已回滚：", err);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
