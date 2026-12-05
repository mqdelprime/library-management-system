# 图书馆管理系统 · PPT 讲解稿（数据库技术主线版）

> 配套 `答辩演示文稿/答辩演示文稿.pptx`，共 16 页，建议时长 12–15 分钟。
> **本次修订原则**：这是数据库课程设计，讲解主线是「业务动作 → 哪条 SQL → 哪个数据库对象」。
> SQL 片段全部摘自 `scripts/schema-pg.sql` 与 `scripts/roles-pg.sql` 原文，现场可对照。
> 前端框架、页面美观不作展示重点，只在第 4 页一句话交代技术分工。

---

## 01 封面（约 30 秒）

**关键词**：题目、数据库课程设计、四个评分点

**讲解词**：
各位老师好，我们小组汇报的题目是《图书馆管理系统课程设计》。这门课是数据库实用技术，所以我们今天的重点不是页面做得多好看，而是**业务背后用了哪些数据库技术**。系统里真实创建了视图、索引、存储过程、函数、触发器和数据库角色，而且这些对象不是摆设——每一个都被应用层真实调用。我们会按评分表逐项说明，最后用只读脚本现场核验。

**过渡句**：先看汇报结构，其中数据库部分是重点。

---

## 02 目录（约 25 秒）

**关键词**：四部分、数据库评分点占主体

**讲解词**：
汇报分四部分。第一部分说明系统要解决什么问题；第二部分是重点，逐项讲数据库对象：视图、索引、存储过程、函数、触发器、权限；第三部分讲这些对象如何支撑借还、预约、批量入库这些业务；第四部分是备份还原和现场核验，以及项目中 AI 的使用。

**过渡句**：先说清楚我们要用数据库解决什么业务问题。

---

## 03 项目背景与目标（约 50 秒）

**关键词**：业务闭环、六张表、约束落点

**讲解词**：
真实图书馆有馆藏、检索、预约、借还、统计和权限六个环节。如果只做一张图书表，这些环节是断的。所以我们设计了六张表：分类、书目、单册、读者、借阅流水、账号。这里第一个关键决策是**书目和单册分开**：自助机扫的是贴在那本书上的条码，不是 ISBN。没有单册表，就不知道扫的是哪一册，也没法表达“三册里丢了一册”。约束直接写在建表语句里，比如 `barcode VARCHAR(30) NOT NULL UNIQUE`，`status VARCHAR(20) DEFAULT '在架' CHECK (status IN ('在架','借出','预约锁定','遗失','损坏','剔除'))`——数据的合法性由数据库守，不靠页面校验。

**过渡句**：在这六张表之上，我们创建了评分要求的全部数据库对象。

---

## 04 从页面到数据库：SQL 如何贯穿业务（约 55 秒）

**关键词**：不展示框架、只看调用链、规则只有一份

**讲解词**：
这页只看一条链：页面上的一次点击，最终落到哪条 SQL。网页侧的操作走服务端动作，自助机走 HTTP 接口，但两条路最后调用的是**同一组存储过程**。比如“借书”这个动作，网页和自助机都执行 `CALL sp_borrow_book($1, $2, $3, $4)`；过程内部做校验，然后 `INSERT INTO borrow_records`，触发器再自动改库存和单册状态。也就是说，业务规则只写在数据库里一份，前端不重复实现。技术栈本身不是本次汇报重点，各位老师关注的是 SQL 是否真实使用。

**过渡句**：数据库是地基，我们先把对象数量和结构说清楚。

---

## 05 数据库设计：六表关系（约 60 秒）

**关键词**：六表、外键、CHECK、单册表

**讲解词**：
六张表的关系写在外键里。比如 `book_copies.book_id INTEGER NOT NULL REFERENCES books(id)`，把单册挂到书目下；`borrow_records.copy_id INTEGER NOT NULL REFERENCES book_copies(id)`，让每次借还都精确到具体那一册。唯一约束落在 `isbn`、`call_number`、`barcode`、`reader_no`、`username` 上；检查约束守住年份、册数和状态枚举；默认值处理计数和时间，例如 `available_copies INTEGER NOT NULL DEFAULT 0 CHECK (available_copies >= 0)`。特别注意 `borrow_records.status` 的四种状态写在 CHECK 里，预约到在借的流转因此不会越界。

**过渡句**：表之上是真实的数据库对象，逐个说。

---

## 06 数据库对象总览（约 55 秒）

**关键词**：4 视图、11 索引、4 过程、2 函数、3 触发器、2 角色

**讲解词**：
按评分对象数：视图四个，索引十一条，存储过程四个，自定义函数两个，触发器三个，数据库角色两个。这里提醒一个口径：索引十一条是十条业务索引加一条 `CREATE INDEX idx_books_fts ON books USING GIN(search_vector)` 全文索引；触发器三个，每个配一个触发器函数。强调这不是写在文件里当摆设的：视图被统计页 `FROM v_xxx` 查询，过程被应用层 `CALL`，函数被视图和过程调用，触发器在插入借阅记录时自动执行。第 14 页我会用只读脚本现场核验。

**过渡句**：先讲四个存储过程，它们承担借还闭环的核心规则。

---

## 07 存储过程驱动借还闭环（约 60 秒）

**关键词**：sp_borrow_book、fn_can_borrow、six CALL、规则集中

**讲解词**：
四个过程对应四个业务动作。借书过程 `sp_borrow_book` 一开始就调函数：`IF fn_can_borrow(p_reader_id) = 0 THEN p_result := '读者不可借书（状态异常或已达上限）'; RETURN; END IF;`——读者状态是否正常、有没有超过上限，由数据库函数判断。接着 `SELECT book_id INTO v_book_id FROM book_copies WHERE id = p_copy_id AND status = '在架'`，只挑在架单册；再查库存；最后 `INSERT INTO borrow_records (...) VALUES (..., CURRENT_DATE, CURRENT_DATE + 30, '在借', p_channel)`。还书过程把状态改成 `'已还'`，过期释放过程用一条 `UPDATE borrow_records SET status = '已取消' WHERE status = '预约' AND reserved_until < CURRENT_TIMESTAMP`。应用层一共六处 `CALL`，网页和自助机共用。

**过渡句**：预约到在借这段流转最容易出错，我们把规则收进了过程。

---

## 08 预约到在借：两条路径，一个出口（约 70 秒，重点页）

**关键词**：触发器锁单册、sp_fulfill_reservation、不重复扣、兜底

**讲解词**：
线上预约时，应用层插入一条 `status='预约'` 的借阅记录，触发器 `trg_after_borrow_insert` 自动执行这段：`UPDATE books SET available_copies = GREATEST(available_copies - 1, 0), reserve_count = reserve_count + 1`，同时 `UPDATE book_copies SET status = '预约锁定'`。到馆后自助机扫条码，走 `sp_fulfill_reservation`，过程先校验记录是不是预约、有没有过期、读者状态是否正常、是否已达上限，然后 `UPDATE borrow_records SET status = '在借', borrow_date = CURRENT_DATE, due_date = CURRENT_DATE + 30, channel = p_channel, reserved_until = NULL`。关键点在 SQL 注释里写着：预约时库存已扣、单册已锁，这里**只推进状态，不重复扣库存**，所以过程另外补一句 `UPDATE books SET borrow_count = borrow_count + 1`，并把单册改成 `'借出'`。线下找书则由管理员在预约管理页点“确认取书”，用 `'人工'` 渠道调用同一个过程。过期未取由 `sp_expire_reservations` 取消。

**过渡句**：业务之外，权限是评分表里另一项，我们做了数据库层和应用层两道。

---

## 09 双层权限（约 60 秒）

**关键词**：CREATE ROLE、GRANT SELECT、REVOKE、permission denied

**讲解词**：
数据库层在 `roles-pg.sql` 里：`CREATE ROLE lib_admin LOGIN PASSWORD 'admin_pg_2026'` 和 `CREATE ROLE lib_reader LOGIN PASSWORD 'reader_pg_2026'`。管理员用 `GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public` 拿到全部权限，还能 `GRANT EXECUTE ON ALL PROCEDURES` 执行存储过程；读者只 `GRANT SELECT ON ALL TABLES`，可以执行两个查询函数，然后显式 `REVOKE INSERT, UPDATE, DELETE ON books, book_copies, borrow_records, readers, users FROM lib_reader`。实测读者写入会报 `permission denied for table books`。应用层是第二道：未登录跳登录页，读者访问管理页跳回检索，自助机接口没有 token 返回 401。两层分别守住数据访问和页面可见性。限制也说明：课程项目用明文 cookie 存会话，真实系统应换签名 Session 或 JWT。

**过渡句**：接下来用 SQL 视角看，读者和管理员的操作分别触发什么查询。

---

## 10 读者端：检索 → 详情 → 预约（约 50 秒）

**关键词**：唯一索引、BETWEEN 不适用、预约触发触发器

**讲解词**：
读者检索走两条路：书名和作者用全文索引 `search_vector @@ plainto_tsquery('simple', $1)`，未命中降级成 `LIKE`；按索书号或条码精确查找则走唯一索引。详情页展示逐册状态，数据来自 `book_copies.status`；发起预约就是插入一条 `status='预约'` 的记录，由触发器扣库存、锁单册，保留截止时间写在 `reserved_until`。读者看不到管理入口，而且手输管理页地址会被拦在请求到达页面之前。这里的技术点是：查询走索引、状态由 CHECK 约束、库存由触发器维护。

**过渡句**：管理端则覆盖六个模块，每个都对应数据库操作。

---

## 11 管理端：六个模块（约 65 秒）

**关键词**：CRUD、批量 INSERT、事务原子性、UNIQUE 查重

**讲解词**：
图书和读者的增删改查直接对应 `INSERT/UPDATE/DELETE`。新书入库是重点：管理员上传 CSV，系统逐行校验，按 ISBN 查重——已存在就只加复本，不存在才新建书目和对应单册，条码自动生成。整批放在一个事务里，单行失败只跳过该行，不留半截数据。这里用到的数据库知识点是四个：事务原子性保证“一个书目 + N 个复本”同时成功或失败；`isbn VARCHAR(32) NOT NULL UNIQUE` 是查重的数据库层保障；批量 INSERT 把清单落成记录；外键保证复本必须挂在有效书目下。统计报表和预约管理分别读视图、调过程，后面细说。

**过渡句**：外部设备不走网页，但走的是同一组 SQL。

---

## 12 自助借还机 API（约 60 秒）

**关键词**：五个接口、checkout、CALL 同一个过程

**讲解词**：
自助机提供五个 HTTP 接口，请求头带 token，不匹配返回 401。重点讲 checkout：扫条码后先查这册有没有预约，有就 `CALL sp_fulfill_reservation(...)` 把预约流转在借且不重复扣库存；没有就 `CALL sp_borrow_book(...)` 直接借出在架单册。网页和自助机如果各写一套 SQL，规则迟早分叉，所以统一到同一组存储过程。这句话在代码里能直接验证：应用层六处 `CALL sp_*`，网页侧和自助机侧调用的是同一批过程。限制是课程项目用固定 token，真实设备需要证书或动态令牌。

**过渡句**：管理端看到的统计数据，来自下面四个视图。

---

## 13 统计报表与检索（约 55 秒）

**关键词**：四个视图、fn_overdue_days、GROUP BY、GIN

**讲解词**：
四个视图直接贴 SQL 定义。`v_hot_books` 是 `SELECT ... FROM books b LEFT JOIN categories c ... ORDER BY b.borrow_count DESC`；`v_overdue` 里调用自定义函数 `fn_overdue_days(br.due_date) AS overdue_days`，筛选条件是 `WHERE br.status = '在借' AND br.due_date < CURRENT_DATE`——逾期天数不是存进去的字段，是函数现算的；`v_category_stats` 用 `GROUP BY c.id, c.name, c.clc_code` 加 `coalesce(sum(...), 0)` 汇总；`v_reader_active` 用 `count(br.id) FILTER (WHERE br.status = '在借')` 统计当前在借数。为什么用视图？口径只有一处，改一次所有页面生效。检索侧的坑是中文短词全文索引命中率低，我们用 GIN 索引加 `LIKE` 降级兜底，触发器 `trg_books_ai` 自动维护 `search_vector`。

**过渡句**：最后讲备份还原和现场核验，把“做了”变成证据。

---

## 14 备份还原与评分核验（约 70 秒，重点页）

**关键词**：pg_dump/pg_restore、12 项、证据

**讲解词**：
备份脚本调 `pg_dump` 生成 SQL 文件到 backups 目录，还原脚本调 `pg_restore`。当前库里有 162 种书、551 单册、125 读者、435 条借阅流水，另有 4 份 CSV 测导入的成功和失败分支。右边是只读核验脚本，它不改库，查三样东西：系统目录确认视图、索引、过程、函数、触发器、角色的真实数量；源码确认应用层真的 `CALL sp_*`、真的 `FROM v_*`；文件确认页面、备份还原脚本和 CSV 存在。一共 12 项，实测全部通过。**注意口径**：评分表是 10 项各 10 分，我们的 12 项是自查扩展，多出来的是应用层真实调用和演示材料。它的价值是把口头描述变成可复现证据。

**过渡句**：说完技术，回答必问问题——AI 在项目里起了什么作用。

---

## 15 项目中的 AI（约 70 秒，必讲页）

**关键词**：用途、四个真问题、验收原则

**讲解词**：
我们不把 AI 说成“帮我写代码所以很快”，而是按四步讲。用途有五类：搭脚手架、把 SQLite 设计迁到 PostgreSQL 的方言改写、实现存储过程和触发器、报错定位、写部署教程。真正卡住我们的有四个问题：第一，改了数据库页面不刷新，我们加了主动失效；第二，预约单册被直借、库存重复扣，最后把规则收进存储过程，并锁定具体单册；第三，权限只在前端藏按钮，改成数据库角色加应用层双重控制；第四，中文短词搜不到，用 GIN 加 LIKE 降级折中。关键是每一项我们都用核验脚本、角色登录实测和浏览器演示验收，不理解的代码不上交。

**过渡句**：最后总结，并说明已知限制。

---

## 16 总结与已知限制（约 45 秒）

**关键词**：对照评分表、四条限制、收尾

**讲解词**：
总结三点。第一，六张表、四个视图、十一条索引、四个存储过程、两个函数、三个触发器、两个数据库角色，全部真实创建。第二，这些对象被应用层真实调用：六处 `CALL sp_*`，四个视图各一处 `FROM v_*`，核验脚本 12 项全过。第三，借还、预约、批量入库、权限这些核心业务都能现场演示，而且每一步都能对应到具体 SQL。坦诚四个限制：会话用明文 cookie；中文分词靠 LIKE 兜底；自助机固定 token；预约过期是惰性触发加手动按钮，真实系统需要定时任务。我们的汇报到此结束，谢谢各位老师。

---

## 现场可念的 SQL 原句（速查）

讲解时如果需要逐字念 SQL，从下表取，**不要临场改写**：

| 技术点 | SQL 原句（摘自 schema-pg.sql / roles-pg.sql） |
|---|---|
| 单册唯一约束 | `barcode VARCHAR(30) NOT NULL UNIQUE` |
| 状态枚举 | `status VARCHAR(20) NOT NULL DEFAULT '在架' CHECK (status IN ('在架','借出','预约锁定','遗失','损坏','剔除'))` |
| 借书校验 | `IF fn_can_borrow(p_reader_id) = 0 THEN ... RETURN; END IF;` |
| 借书落库 | `INSERT INTO borrow_records (...) VALUES (..., CURRENT_DATE, CURRENT_DATE + 30, '在借', p_channel);` |
| 预约锁单册 | `UPDATE book_copies SET status = '预约锁定' WHERE id = NEW.copy_id;` |
| 还书恢复 | `UPDATE book_copies SET status = '在架' WHERE id = NEW.copy_id;` |
| 过期释放 | `UPDATE borrow_records SET status = '已取消' WHERE status = '预约' AND reserved_until < CURRENT_TIMESTAMP;` |
| 预约取书 | `UPDATE borrow_records SET status = '在借', ... , reserved_until = NULL WHERE id = p_record_id;` |
| 逾期函数 | `fn_overdue_days(br.due_date) AS overdue_days`（在 `v_overdue` 中调用） |
| 分类统计 | `GROUP BY c.id, c.name, c.clc_code;` + `coalesce(sum(b.total_copies), 0)` |
| 全文索引 | `CREATE INDEX idx_books_fts ON books USING GIN(search_vector);` |
| 全文触发器 | `CREATE TRIGGER trg_books_ai BEFORE INSERT OR UPDATE ON books FOR EACH ROW EXECUTE FUNCTION trg_books_search_fn();` |
| 角色 | `CREATE ROLE lib_reader LOGIN PASSWORD 'reader_pg_2026';` |
| 只读授权 | `GRANT SELECT ON ALL TABLES IN SCHEMA public TO lib_reader;` |
| 显式收回 | `REVOKE INSERT, UPDATE, DELETE ON books, book_copies, borrow_records, readers, users FROM lib_reader;` |

## 时间控制提示

| 段落 | 页码 | 建议时长 |
|---|---|---|
| 开场与背景 | 01–04 | 约 3 分钟 |
| 数据库评分点 | 05–09 | 约 5 分钟（重点） |
| 业务与角色 | 10–13 | 约 4 分钟 |
| 验证与 AI | 14–16 | 约 3 分钟（重点） |

若时间被压缩到 8 分钟，优先保留 **05、06、07、08、09、14、15、16** 八页，其余一页一句话带过。
