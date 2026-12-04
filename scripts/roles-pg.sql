-- ============================================================
-- 权限控制（评分项 10）：PostgreSQL 角色与授权
-- 运行：psql -U postgres -d library_db -f scripts/roles-pg.sql
-- ============================================================

-- 管理员角色：可增删改查所有表，可执行存储过程
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'lib_admin') THEN
    CREATE ROLE lib_admin LOGIN PASSWORD 'admin_pg_2026';
  END IF;
END $$;

-- 读者角色：只能 SELECT，不能写；可执行查询类函数
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'lib_reader') THEN
    CREATE ROLE lib_reader LOGIN PASSWORD 'reader_pg_2026';
  END IF;
END $$;

-- 授权管理员
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO lib_admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO lib_admin;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO lib_admin;
GRANT EXECUTE ON ALL PROCEDURES IN SCHEMA public TO lib_admin;

-- 授权读者：只读 + 视图 + 函数
GRANT SELECT ON ALL TABLES IN SCHEMA public TO lib_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO lib_reader;
GRANT EXECUTE ON FUNCTION fn_overdue_days(date) TO lib_reader;
GRANT EXECUTE ON FUNCTION fn_can_borrow(integer) TO lib_reader;

-- 显式回收写权限（演示 REVOKE）
REVOKE INSERT, UPDATE, DELETE ON books, book_copies, borrow_records, readers, users FROM lib_reader;

-- 验证：\du 可查看角色
