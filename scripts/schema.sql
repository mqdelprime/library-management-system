CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  isbn TEXT NOT NULL UNIQUE,
  call_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT,
  publisher TEXT,
  publish_year INTEGER,
  category_id INTEGER,
  total_copies INTEGER NOT NULL DEFAULT 0,
  available_copies INTEGER NOT NULL DEFAULT 0,
  borrow_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  reserve_count INTEGER NOT NULL DEFAULT 0,
  location TEXT,
  acquisition_date TEXT,
  source TEXT NOT NULL DEFAULT '采购',
  price REAL,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX IF NOT EXISTS idx_books_isbn ON books(isbn);
CREATE INDEX IF NOT EXISTS idx_books_call_number ON books(call_number);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_books_category ON books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_borrow_count ON books(borrow_count);

-- 读者表
CREATE TABLE IF NOT EXISTS readers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reader_no TEXT NOT NULL UNIQUE,
  card_uid TEXT UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  reader_type TEXT NOT NULL DEFAULT '学生' CHECK (reader_type IN ('学生','教师')),
  max_borrow_limit INTEGER NOT NULL DEFAULT 5 CHECK (max_borrow_limit > 0),
  status TEXT NOT NULL DEFAULT '正常' CHECK (status IN ('正常','挂失','黑名单')),
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 馆藏单册表（逐册追踪）
CREATE TABLE IF NOT EXISTS book_copies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL REFERENCES books(id),
  barcode TEXT NOT NULL UNIQUE,
  copy_number TEXT,
  status TEXT NOT NULL DEFAULT '在架' CHECK (status IN ('在架','借出','预约锁定','遗失','损坏','剔除')),
  location TEXT
);

-- 借阅流水表
CREATE TABLE IF NOT EXISTS borrow_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL REFERENCES books(id),
  copy_id INTEGER NOT NULL REFERENCES book_copies(id),
  reader_id INTEGER NOT NULL REFERENCES readers(id),
  borrow_date TEXT,
  due_date TEXT,
  return_date TEXT,
  status TEXT NOT NULL DEFAULT '预约' CHECK (status IN ('预约','在借','已还','已取消')),
  channel TEXT NOT NULL DEFAULT '人工' CHECK (channel IN ('线上','自助机','人工')),
  renew_count INTEGER NOT NULL DEFAULT 0,
  fine_paid INTEGER NOT NULL DEFAULT 0,
  reserved_until TEXT,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

CREATE INDEX IF NOT EXISTS idx_copies_book ON book_copies(book_id);
CREATE INDEX IF NOT EXISTS idx_copies_status ON book_copies(status);
CREATE INDEX IF NOT EXISTS idx_borrow_reader_status ON borrow_records(reader_id, status);
CREATE INDEX IF NOT EXISTS idx_borrow_due ON borrow_records(due_date);
CREATE INDEX IF NOT EXISTS idx_borrow_status ON borrow_records(status);

-- 触发器：借出时更新统计与单册状态
CREATE TRIGGER IF NOT EXISTS trg_after_borrow_insert
AFTER INSERT ON borrow_records
WHEN NEW.status = '在借'
BEGIN
  UPDATE books SET borrow_count = borrow_count + 1, available_copies = MAX(available_copies - 1, 0) WHERE id = NEW.book_id;
  UPDATE book_copies SET status = '借出' WHERE id = NEW.copy_id;
END;

-- 触发器：归还时恢复库存与单册状态
CREATE TRIGGER IF NOT EXISTS trg_after_return
AFTER UPDATE OF status ON borrow_records
WHEN NEW.status = '已还' AND OLD.status <> '已还'
BEGIN
  UPDATE books SET available_copies = available_copies + 1 WHERE id = NEW.book_id;
  UPDATE book_copies SET status = '在架' WHERE id = NEW.copy_id;
END;

-- 分类表（中图法）
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  clc_code TEXT NOT NULL,
  description TEXT
);

-- 登录凭证表（管理员账号 + 读者账号）
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '读者' CHECK (role IN ('管理员','读者')),
  reader_id INTEGER REFERENCES readers(id),
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 四个统计视图（课程知识点：视图 + JOIN + GROUP BY + 聚合）
CREATE VIEW IF NOT EXISTS v_hot_books AS
SELECT b.id, b.title, b.call_number, b.borrow_count, b.total_copies, b.available_copies,
       c.name AS category_name, c.clc_code
FROM books b LEFT JOIN categories c ON b.category_id = c.id
WHERE b.is_deleted = 0
ORDER BY b.borrow_count DESC, b.id;

CREATE VIEW IF NOT EXISTS v_overdue AS
SELECT br.id, br.borrow_date, br.due_date,
       CAST(julianday('now') - julianday(br.due_date) AS INTEGER) AS overdue_days,
       r.name AS reader_name, r.reader_no, bk.title, bk.call_number, bc.barcode
FROM borrow_records br
JOIN readers r ON br.reader_id = r.id
JOIN books bk ON br.book_id = bk.id
JOIN book_copies bc ON br.copy_id = bc.id
WHERE br.status = '在借' AND br.due_date < date('now');

CREATE VIEW IF NOT EXISTS v_category_stats AS
SELECT c.id, c.name, c.clc_code,
       count(b.id) AS title_count,
       coalesce(sum(b.total_copies), 0) AS total_copies,
       coalesce(sum(b.available_copies), 0) AS available_copies,
       coalesce(sum(b.borrow_count), 0) AS total_borrows
FROM categories c LEFT JOIN books b ON b.category_id = c.id AND b.is_deleted = 0
GROUP BY c.id, c.name, c.clc_code;

CREATE VIEW IF NOT EXISTS v_reader_active AS
SELECT r.id, r.name, r.reader_no, r.reader_type,
       count(br.id) AS borrow_times,
       sum(CASE WHEN br.status = '在借' THEN 1 ELSE 0 END) AS active_now
FROM readers r LEFT JOIN borrow_records br ON br.reader_id = r.id
WHERE r.is_deleted = 0
GROUP BY r.id, r.name, r.reader_no, r.reader_type
ORDER BY borrow_times DESC;

-- FTS5 全文索引（中文友好：trigram 分词器，支持任意子串匹配）
-- content='' 表示外部内容表，索引不重复存数据，rowid 与 books.id 对齐
CREATE VIRTUAL TABLE IF NOT EXISTS books_fts USING fts5(
  title, author, publisher, call_number, isbn,
  content='', tokenize='trigram'
);

-- 同步触发器：books 写入时自动维护 FTS 索引
CREATE TRIGGER IF NOT EXISTS trg_books_ai AFTER INSERT ON books BEGIN
  INSERT INTO books_fts(rowid, title, author, publisher, call_number, isbn)
  VALUES (new.id, new.title, new.author, new.publisher, new.call_number, new.isbn);
END;

CREATE TRIGGER IF NOT EXISTS trg_books_ad AFTER DELETE ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, publisher, call_number, isbn)
  VALUES ('delete', old.id, old.title, old.author, old.publisher, old.call_number, old.isbn);
END;

CREATE TRIGGER IF NOT EXISTS trg_books_au AFTER UPDATE ON books BEGIN
  INSERT INTO books_fts(books_fts, rowid, title, author, publisher, call_number, isbn)
  VALUES ('delete', old.id, old.title, old.author, old.publisher, old.call_number, old.isbn);
  INSERT INTO books_fts(rowid, title, author, publisher, call_number, isbn)
  VALUES (new.id, new.title, new.author, new.publisher, new.call_number, new.isbn);
END;
