# 图书馆管理系统

Next.js 16 + React 19 + PostgreSQL 课程设计项目，含读者端、管理端、预约流转、自助机 API、统计报表与 CSV 导入。

## 1. 准备环境

### Windows（推荐）

1. **装 Node.js 22**

   去 <https://nodejs.org/> 下载 LTS 版安装。项目里的 `.nvmrc` 写的是 `22`。

   ```powershell
   node -v
   npm -v
   ```

   **预期输出**：`v22.x.x` 和 `10.x.x` 之类的版本号。

2. **装 Git**

   去 <https://git-scm.com/download/win> 下载安装，一路默认即可。

   ```powershell
   git --version
   ```

   **预期输出**：`git version 2.x.x`。

3. **装 PostgreSQL 18**

   去 <https://www.postgresql.org/download/windows/> 下载 EDB 安装包。安装注意：

   - 端口保持 `5432`
   - 记住 `postgres` 用户密码
   - 勾选 **Command Line Tools**
   - 默认路径通常是 `C:\Program Files\PostgreSQL\18`

   ```powershell
   psql --version
   ```

   **预期输出**：`psql (PostgreSQL) 18.x`。  
   若提示找不到 `psql`，把 `C:\Program Files\PostgreSQL\18\bin` 加入 `PATH`，然后**重新打开 PowerShell**。

### macOS / Linux

```bash
# macOS
brew install node@22 git postgresql@18

# Ubuntu / Debian
sudo apt update
sudo apt install -y git postgresql postgresql-contrib
```

验证：

```bash
node -v
npm -v
git --version
psql --version
```

**预期效果**：四条命令都返回版本号，不报“command not found”。

## 2. 拉代码、装依赖

```bash
git clone https://github.com/mqdelprime/library-management-system.git
cd library-management-system
npm install
```

**预期效果**：

- 当前目录出现 `library-management-system`
- `npm install` 结束时不出现 `ERR!`
- 项目里出现 `node_modules/`

项目自带 `.npmrc`，使用 npmmirror 镜像，避免默认源 SSL 问题。

## 3. 建数据库

Windows PowerShell：

```powershell
$env:PGPASSWORD="你的postgres密码"
psql -h 127.0.0.1 -U postgres -c "CREATE DATABASE library_db;"
```

macOS / Linux：

```bash
export PGPASSWORD="你的postgres密码"
psql -h 127.0.0.1 -U postgres -c "CREATE DATABASE library_db;"
```

**预期输出**：`CREATE DATABASE`，或命令静默成功。若提示数据库已存在，可直接继续下一步。

## 4. 配置环境变量

```bash
cp .env.example .env.local
```

编辑 `.env.local`：

```env
DATABASE_URL=postgresql://postgres:你的密码@127.0.0.1:5432/library_db
KIOSK_TOKEN=library-kiosk-2026
```

**预期效果**：项目根目录出现 `.env.local`，密码已换成你本机 PostgreSQL 的密码。  
不要把 `.env.local` 提交到 GitHub。

## 5. 初始化数据

推荐完整演示数据：

```bash
node scripts/seed-pg.mjs
node scripts/seed-bulk-pg.mjs
```

**预期输出**：

- 第一条输出：`种子数据完成： { books: 12, ... }`
- 第二条输出：`批量数据灌入完成： ...` 和 `本次新增 150 种图书 / ...`
- 如果看到 `种子数据已存在`，说明批量数据已经灌过，可跳过

如果只要空表：

```bash
psql -h 127.0.0.1 -U postgres -d library_db -v ON_ERROR_STOP=1 -f scripts/schema-pg.sql
```

**预期效果**：命令正常结束，无 `ERROR`。

可选：创建数据库角色（评分演示用）：

```bash
psql -h 127.0.0.1 -U postgres -d library_db -v ON_ERROR_STOP=1 -f scripts/roles-pg.sql
```

**预期效果**：命令正常结束，无 `ERROR`。

## 6. 启动

```bash
npm run dev
```

打开：<http://127.0.0.1:3000>

**预期输出**：终端显示 `Ready`，浏览器打开首页，能看到“图书馆”主视觉和服务入口。

生产模式：

```bash
npm run build
npm run start -- -H 127.0.0.1 -p 3100
```

**预期输出**：构建显示 `Compiled successfully`；启动后访问 <http://127.0.0.1:3100> 正常显示首页。

## 7. 演示账号

| 角色 | 账号 | 密码 | 预期效果 |
|---|---|---|---|
| 管理员 | `admin` | `admin123` | 顶部导航显示图书管理、借阅办理、预约管理、统计报表，无“我的预约” |
| 读者 | `2024010001` | `123456` | 顶部导航显示图书检索、我的预约，无管理端入口 |

## 8. 常见问题与自检

- 页面返回 `502`：先查代理，地址用 `127.0.0.1`，不要只写 `localhost`。
- `psql` 中文编码报错：用 `-f scripts/schema-pg.sql`，不要在控制台直接粘贴中文 SQL。
- 端口被占：`npm run dev -- -p 3001`。

答辩前自检：

```bash
npm run lint
npm run build
node scripts/verify-scoring.mjs
```

**预期输出**：前两条无报错；第三条显示 `合计 12 项，通过 12 项，失败 0 项。`
