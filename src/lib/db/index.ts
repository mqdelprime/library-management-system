import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

// PostgreSQL 连接：本机 18，库 library_db
// 生产环境应把连接串放到环境变量，课程项目用默认值便于演示
const connectionString =
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/library_db";

const pool = new Pool({ connectionString, max: 10 });

export const db = drizzle(pool, { schema });
export { pool };
