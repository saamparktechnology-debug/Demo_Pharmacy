import mysql, { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import fs from "fs";
import path from "path";

const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_NAME = process.env.DB_NAME || "saampark_pharmacy";
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";

declare global {
  // eslint-disable-next-line no-var
  var __saamparkPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __saamparkSchemaReady: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (!global.__saamparkPool) {
    global.__saamparkPool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      database: DB_NAME,
      user: DB_USER,
      password: DB_PASSWORD,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
      dateStrings: true,
    });
  }
  return global.__saamparkPool;
}

export async function ensureDatabase(): Promise<void> {
  if (global.__saamparkSchemaReady) return global.__saamparkSchemaReady;

  global.__saamparkSchemaReady = (async () => {
    const conn = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      multipleStatements: true,
      charset: "utf8mb4",
    });
    try {
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await conn.query(`USE \`${DB_NAME.replace(/`/g, "")}\``);
      const schemaPath = path.join(process.cwd(), "db", "schema.sql");
      const sql = fs.readFileSync(schemaPath, "utf8");
      await conn.query(sql);
    } finally {
      await conn.end();
    }
  })();

  return global.__saamparkSchemaReady;
}

export async function query<T = RowDataPacket>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureDatabase();
  const [rows] = await getPool().query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

export async function queryOne<T = RowDataPacket>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<ResultSetHeader> {
  await ensureDatabase();
  const [result] = await getPool().execute<ResultSetHeader>(sql, params as never);
  return result;
}

export async function transaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  await ensureDatabase();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const res = await fn(conn);
    await conn.commit();
    return res;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
