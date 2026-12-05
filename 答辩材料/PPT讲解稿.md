# 图书馆管理系统 · PPT 讲解稿（数据库技术主线版）

> 配套 `答辩演示文稿/答辩演示文稿.pptx`，共 16 页，建议时长 12–15 分钟。
> **本次修订原则**：这是数据库课程设计，讲解主线是「业务动作 → 哪条 SQL → 哪个数据库对象」。
> SQL 片段全部摘自 `scripts/schema-pg.sql` 与 `scripts/roles-pg.sql` 原文，现场可对照。
> 前端框架、页面美观不作展示重点。

---

## 01 封面（约 30 秒）

**关键词**：数据库课程设计、SQL 实现、原理验证

**讲解词**：
各位老师好，我们小组汇报的题目是《图书馆管理系统课程设计》。这门课是数据库实用技术，所以今天重点不是页面做得多好看，而是**业务背后用了哪些数据库技术**。系统里真实创建了视图、索引、存储过程、函数、触发器和数据库角色，而且每个都被应用层真实调用。我们会按评分表逐项说明，最后用只读脚本现场核验。

**过渡句**：先看汇报结构，数据库部分是主体。

---

## 02 目录（约 25 秒）

**关键词**：五部分、数据库为主体

**讲解词**：
汇报分五部分。第一，评分表十项怎么落在系统里；第二，数据库设计与原理，包括六表关系、约束、事务和状态流转；第三是重点，六个数据库对象逐个贴 SQL 原文；第四讲一次业务点击背后的完整 SQL 调用链；第五是备份还原、核验脚本和 AI 的使用。

**过渡句**：先对照评分表，明确今天要覆盖什么。

---

## 03 评分表十项：每项 10 分（约 50 秒）

**关键词**：10 项 × 10 分、未使用得 0 分、口径说明

**讲解词**：
评分表原文是十项各十分：独立完成、可运行、增删改、视图、索引、存储过程、触发器、函数、备份还原、权限控制。备注写得很直白——**“如果没有使用上述某项技术，那么该小项得分为 0”**。所以下面的汇报逐项给证据：对象在库里可以查系统目录，调用在代码里可以 grep，结果可以用只读脚本复核。这里说明一个口径：评分表是十项，我们的 verify-scoring 是十二项自查，多出来的是应用层真实调用和演示材料。

**过渡句**：先看地基——六张表怎么把业务落成外键和约束。

---

## 04 数据库设计：六表关系（约 60 秒）

**关键词**：六表、单册表、约束落点

**讲解词**：
六张表：分类、书目、单册、读者、借阅流水、账号。第一个关键决策是**书目和单册分开**：自助机扫的是贴在那本书上的条码，不是 ISBN。没有单册表，就不知道扫的是哪一册，也没法表达“三册里丢了一册”。约束直接写在建表语句里：`book_copies.book_id INTEGER NOT NULL REFERENCES books(id)` 把单册挂到书目下；`borrow_records.copy_id` 让每次借还精确到具体那一册。唯一约束落在 ISBN、索书号、条码、学号和用户名；CHECK 守住年份、册数和状态枚举；默认值处理计数和时间。

**过渡句**：这些约束背后是三条数据库原理。

---

## 05 数据库原理：约束、事务与状态流转（约 60 秒）

**关键词**：完整性、事务原子性、状态流转

**讲解词**：
第一是完整性约束。屏幕上这段是原文：`barcode VARCHAR(30) NOT NULL UNIQUE`，`status VARCHAR(20) DEFAULT '在架' CHECK (status IN ('在架','借出','预约锁定','遗失','损坏','剔除'))`。数据合法性由数据库守，不靠页面校验。第二是事务原子性：新书入库时一个书目加 N 个复本必须同时成功或同时失败，单行失败跳过、不留半截数据，重复 ISBN 靠 UNIQUE 在数据库层兜底。第三是状态流转：CHECK 限定四种状态，预约到在借、预约到已取消。逾期不作为状态存储，而是视图里用函数按应还日期现算，避免数据和日期对不上。

**过渡句**：在这六张表之上，我们创建了评分要求的全部数据库对象。

---

## 06 数据库对象总览（约 55 秒）

**关键词**：4 / 11 / 4 / 2 / 3 / 2、都不是摆设

**讲解词**：
视图四个、索引十一条、存储过程四个、函数两个、触发器三个、角色两个。提醒一个口径：十一条索引是十条业务索引加一条 `CREATE INDEX idx_books_fts ON books USING GIN(search_vector)` 全文索引；三个触发器每个配一个触发器函数。注意 `schema-pg.sql` 头部注释写的“10 索引、5 触发器”是早期草稿遗留，实际数量以系统目录和核验脚本为准。这些对象不是摆设：视图被统计页 `FROM v_xxx` 查询，过程被应用层 `CALL`，函数被视图和过程调用，触发器在借还预约时自动执行。

**过渡句**：逐个贴 SQL。先看视图。

---

## 07 视图 SQL（约 60 秒）

**关键词**：v_overdue 原文、函数被视图调用、口径集中

**讲解词**：
屏幕上是 `v_overdue` 的完整原文。重点看这一行：`fn_overdue_days(br.due_date) AS overdue_days`——逾期天数不是存进去的字段，是视图调用自定义函数现算的。筛选条件是 `WHERE br.status = '在借' AND br.due_date < CURRENT_DATE`，四个 JOIN 把借阅记录、读者、书目、单册串起来。另外三个视图：`v_hot_books` 按 `borrow_count DESC` 排热点，`v_category_stats` 用 `GROUP BY` 加 `coalesce(sum(...))` 汇总，`v_reader_active` 用 `count(*) FILTER` 统计当前在借数。应用层四个视图各有一处 `FROM v_xxx`，统计页只做展示。为什么用视图？口径只有一处，改一次所有页面同时生效。

**过渡句**：视图之外，索引决定检索体验。

---

## 08 索引 SQL（约 55 秒）

**关键词**：唯一索引、复合索引、GIN 全文索引

**讲解词**：
十一条索引分三类。唯一索引防重复、精确查找，比如 `idx_books_isbn` 和单册条码索引；复合索引 `idx_borrow_reader_status ON borrow_records(reader_id, status)` 服务“查某人未还”这个核心场景；全文索引 `CREATE INDEX idx_books_fts ON books USING GIN(search_vector)`。全文索引字段由触发器自动维护：`CREATE TRIGGER trg_books_ai BEFORE INSERT OR UPDATE ON books FOR EACH ROW EXECUTE FUNCTION trg_books_search_fn()`，所以索引不会和书名脱节。查询用 `@@ plainto_tsquery('simple', $1)`，simple 配置对中文短词命中有限，未命中降级 LIKE。现场可以用 EXPLAIN 验证走 Bitmap Index Scan。

**过渡句**：索引是查询层，借还规则则由存储过程承担。

---

## 09 存储过程 SQL（约 65 秒）

**关键词**：sp_borrow_book、fn_can_borrow、6 处 CALL

**讲解词**：
四个过程：借书、还书、过期释放、预约取书。屏幕上是 `sp_borrow_book` 的关键片段。第一句 `IF fn_can_borrow(p_reader_id) = 0 THEN ... RETURN`——读者状态是否正常、有没有超过上限，由数据库函数判断，页面不做这个判断。接着 `SELECT book_id INTO v_book_id FROM book_copies WHERE id = p_copy_id AND status = '在架'`，只挑在架单册；最后 `INSERT INTO borrow_records (...) VALUES (..., CURRENT_DATE + 30, '在借', p_channel)`。应用层六处 CALL，网页和自助机调用同一组过程。业务规则只写一份，不会出现两套实现。

**过渡句**：过程负责决策，真正改库存的是触发器。

---

## 10 触发器 SQL（约 60 秒）

**关键词**：trg_after_borrow_insert、库存与单册同步、NEW/OLD 对比

**讲解词**：
屏幕上是 `trg_after_borrow_insert` 的原文：`AFTER INSERT ON borrow_records FOR EACH ROW EXECUTE FUNCTION trg_after_borrow_insert_fn()`。触发器函数里 `IF NEW.status = '在借' THEN` 分支把 `available_copies` 用 `GREATEST(available_copies - 1, 0)` 减一并把单册改成“借出”；预约分支则把单册锁成“预约锁定”。第二个触发器 `trg_after_return` 在归还时恢复，用 `NEW.status = '已还' AND OLD.status = '在借'` 对比，保证重复点归还不会多加库存。第三个 `trg_books_ai` 维护全文索引。现场验证很直接：借书前后查 `available_copies` 和单册 `status`，变化完全由触发器完成，页面只做了 INSERT。

**过渡句**：过程和触发器里都调了函数。

---

## 11 自定义函数（约 50 秒）

**关键词**：fn_overdue_days 完整原文、两个调用点

**讲解词**：
屏幕上是 `fn_overdue_days` 的完整原文：`IF p_due IS NULL OR p_due >= CURRENT_DATE THEN RETURN 0; END IF; RETURN CURRENT_DATE - p_due;`。它被 `v_overdue` 视图调用，把逾期天数算出来。第二个函数 `fn_can_borrow` 被 `sp_borrow_book` 过程调用，校验三件事：读者状态、借阅上限、当前在借数。函数不是定义了不用——视图和过程里都有真实调用点，可以用 grep 在源码里定位。

**过渡句**：数据库层还有一道门——权限控制。

---

## 12 权限控制 SQL（约 60 秒）

**关键词**：CREATE ROLE、GRANT、REVOKE、permission denied

**讲解词**：
数据库层在 `roles-pg.sql` 里：`CREATE ROLE lib_admin LOGIN PASSWORD 'admin_pg_2026'` 和 `CREATE ROLE lib_reader LOGIN PASSWORD 'reader_pg_2026'`。管理员用 `GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public` 拿到全部权限，还能执行所有存储过程；读者只 `GRANT SELECT ON ALL TABLES`，然后显式 `REVOKE INSERT, UPDATE, DELETE ON books, book_copies, borrow_records, readers, users FROM lib_reader`。实测读者写入报 `permission denied for table books`。应用层是第二道：未登录跳登录页，读者访问管理页跳回检索，自助机接口没有 token 返回 401。两层分别守住数据访问和页面可见性。限制也说明：课程项目用明文 cookie，真实系统应换签名 Session 或 JWT。

**过渡句**：讲完数据库对象，用一页说明业务怎么落到这些 SQL 上。

---

## 13 一次点击背后的 SQL 调用链（约 55 秒）

**关键词**：六步链路、业务是载体、前端不重复实现

**讲解词**：
这是唯一一页讲业务，目的不是展示页面，而是说明一次借书点击如何落到数据库。六步：页面只传读者 ID、单册 ID、渠道；然后 `CALL sp_borrow_book` 把规则交给数据库；过程调 `fn_can_borrow` 校验；`INSERT INTO borrow_records` 落一条在借记录；触发器把库存减一、单册改“借出”；最后页面显示结果，数据库里记录、库存、单册三者一致。批量入库同样落在这条链上：CSV 到事务，到 UNIQUE 查重，到批量 INSERT，到外键约束。前端只负责发起动作，不重复实现业务规则。

**过渡句**：最后讲运维、核验和 AI。

---

## 14 备份还原与评分核验（约 70 秒）

**关键词**：pg_dump / pg_restore、12 项、证据

**讲解词**：
备份脚本调 `pg_dump` 生成 SQL 文件到 backups 目录，还原脚本调 `pg_restore`。当前库里有 162 种书、551 单册、125 读者、435 条借阅流水，另有 4 份 CSV 测导入的成功和失败分支。右边是只读核验脚本，查三样东西：系统目录确认视图、索引、过程、函数、触发器、角色的真实数量；源码确认应用层真的 `CALL sp_*`、真的 `FROM v_*`；文件确认页面、备份还原脚本和 CSV 存在。一共 12 项，实测全部通过。口径再强调一次：评分表十项，这十二项是扩展自查。价值是把口头描述变成可复现证据。

**过渡句**：说完技术，回答必问问题——AI 在项目里起了什么作用。

---

## 15 项目中的 AI（约 70 秒，必讲页）

**关键词**：用途、四个真问题、验收原则

**讲解词**：
我们不把 AI 说成“帮我写代码所以很快”，而是按四步讲。用途有五类：搭脚手架、把 SQLite 设计迁到 PostgreSQL 的方言改写、实现存储过程和触发器、报错定位、写部署教程。真正卡住我们的有四个问题：第一，改了数据库页面不刷新，我们加了主动失效；第二，预约单册被直借、库存重复扣，最后把规则收进存储过程并锁定具体单册；第三，权限只在前端藏按钮，改成数据库角色加应用层双重控制；第四，中文短词搜不到，用 GIN 加 LIKE 降级折中。关键是每一项都用核验脚本、角色登录实测、现场 SQL 验证来验收，不理解的代码不上交。

**过渡句**：最后总结，并说明已知限制。

---

## 16 总结与已知限制（约 45 秒）

**关键词**：三点总结、四条限制、收尾

**讲解词**：
总结三点。第一，对象真实创建：4 视图、11 索引、4 过程、2 函数、3 触发器、2 角色。第二，对象被真实调用：6 处 `CALL sp_*`，4 个视图各有 `FROM v_*`，函数被视图和过程调用。第三，可现场验证：EXPLAIN 走索引、触发器前后数据变化、lib_reader 写入被拒。坦诚四个限制：会话用明文 cookie；中文分词靠 LIKE 兜底；自助机固定 token；预约过期是惰性触发加手动按钮，真实系统需要定时任务。我们的汇报到此结束，谢谢各位老师。

---

## 现场可念的 SQL 原句（速查）

讲解时如果需要逐字念 SQL，从下表取，**不要临场改写**：

| 技术点 | SQL 原句（摘自 schema-pg.sql / roles-pg.sql） |
|---|---|
| 单册唯一约束 | `barcode VARCHAR(30) NOT NULL UNIQUE` |
| 状态枚举 | `status VARCHAR(20) NOT NULL DEFAULT '在架' CHECK (status IN ('在架','借出','预约锁定','遗失','损坏','剔除'))` |
| 借书校验 | `IF fn_can_borrow(p_reader_id) = 0 THEN ... RETURN; END IF;` |
| 借书落库 | `INSERT INTO borrow_records (...) VALUES (..., CURRENT_DATE + 30, '在借', p_channel);` |
| 预约锁单册 | `UPDATE book_copies SET status = '预约锁定' WHERE id = NEW.copy_id;` |
| 还书恢复 | `UPDATE book_copies SET status = '在架' WHERE id = NEW.copy_id;` |
| 过期释放 | `UPDATE borrow_records SET status = '已取消' WHERE status = '预约' AND reserved_until < CURRENT_TIMESTAMP;` |
| 预约取书 | `UPDATE borrow_records SET status = '在借', ... , reserved_until = NULL WHERE id = p_record_id;` |
| 逾期函数 | `RETURN CURRENT_DATE - p_due;`（在 `v_overdue` 中调用） |
| 分类统计 | `GROUP BY c.id, c.name, c.clc_code;` + `coalesce(sum(b.total_copies), 0)` |
| 全文索引 | `CREATE INDEX idx_books_fts ON books USING GIN(search_vector);` |
| 全文触发器 | `CREATE TRIGGER trg_books_ai BEFORE INSERT OR UPDATE ON books FOR EACH ROW EXECUTE FUNCTION trg_books_search_fn();` |
| 角色 | `CREATE ROLE lib_reader LOGIN PASSWORD 'reader_pg_2026';` |
| 只读授权 | `GRANT SELECT ON ALL TABLES IN SCHEMA public TO lib_reader;` |
| 显式收回 | `REVOKE INSERT, UPDATE, DELETE ON books, book_copies, borrow_records, readers, users FROM lib_reader;` |

## 时间控制提示

| 段落 | 页码 | 建议时长 |
|---|---|---|
| 评分与设计 | 01–05 | 约 4 分钟 |
| 数据库对象与 SQL | 06–12 | 约 7 分钟（重点） |
| 业务调用链与验证 | 13–14 | 约 2.5 分钟（重点） |
| AI 与总结 | 15–16 | 约 2 分钟 |

若时间被压缩到 8 分钟，优先保留 **03、05、06、07、09、10、12、14、16** 九页，其余一页一句话带过。
