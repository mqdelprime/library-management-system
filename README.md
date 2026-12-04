# 图书馆管理系统

Next.js 16 + React 19 + PostgreSQL 课程设计项目，含读者端、管理端、预约流转、自助机 API、统计报表与 CSV 导入。

## 1. 准备环境

### Windows（推荐）

1. **装 Node.js 22**

   去 <https://nodejs.org/> 下载 LTS 版安装。项目里的 `.nvmrc` 写的是 `22`，版本一致最省事。

   安装后打开 PowerShell 验证：

   ```powershell
   node -v
   npm -v
   ```

2. **装 Git**

   去 <https://git-scm.com/download/win> 下载安装，一路默认即可。

   ```powershell
   git --version
   ```

3. **装 PostgreSQL 18**

   去 <https://www.postgresql.org/download/windows/> 下载 EDB 安装包。安装时注意：

   - 端口保持 `5432`
   - 记住 `postgres` 用户的密码
   - 组件勾选 **Command Line Tools**
   - 安装路径默认通常是 `C:\Program Files\PostgreSQL\18`

   验证：

   ```powershell
   psql --version
   ```

   如果提示找不到 `psql`，把 `C:\Program Files\PostgreSQL\18\bin` 加入系统 `PATH`，然后**重新打开 PowerShell**。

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

## 2. 拉代码、装依赖

```bash
git clone https://github.com/mqdelprime/library-management-system.git
cd library-management-system
npm install
```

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

## 4. 配置环境变量

```bash
cp .env.example .env.local
```

编辑 `.env.local`：

```env
DATABASE_URL=postgresql://postgres:你的密码@127.0.0.1:5432/library_db
KIOSK_TOKEN=library-kiosk-2026
```

> 不要把 `.env.local` 提交到 GitHub。

## 5. 初始化数据

推荐完整演示数据：

```bash
node scripts/seed-pg.mjs
node scripts/seed-bulk-pg.mjs
```

- `seed-pg.mjs`：重建表并插入基础数据
- `seed-bulk-pg.mjs`：追加 150 种书 / 500+ 单册 / 120 读者 / 400+ 流水，可重复运行

如果只要空表：

```bash
psql -h 127.0.0.1 -U postgres -d library_db -v ON_ERROR_STOP=1 -f scripts/schema-pg.sql
```

可选：创建数据库角色（评分演示用）：

```bash
psql -h 127.0.0.1 -U postgres -d library_db -v ON_ERROR_STOP=1 -f scripts/roles-pg.sql
```

## 6. 启动

```bash
npm run dev
```

打开：<http://127.0.0.1:3000>

生产模式：

```bash
npm run build
npm run start -- -H 127.0.0.1 -p 3100
```

## 7. 演示账号

| 角色 | 账号 | 密码 |
|---|---|---|
| 管理员 | `admin` | `admin123` |
| 读者 | `2024010001` | `123456` |

## 8. 常见问题

- 页面返回 `502`：先查代理，地址用 `127.0.0.1`，不要只写 `localhost`。
- `psql` 中文编码报错：用 `-f scripts/schema-pg.sql`，不要在控制台直接粘贴中文 SQL。
- 端口被占：`npm run dev -- -p 3001`。
- 答辩前自检：`npm run lint`、`npm run build`、`node scripts/verify-scoring.mjs`。
