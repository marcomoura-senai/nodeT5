import { Pool } from "pg";

export const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  database: process.env.DB_NAME,
  max: 10,
  min: 2
});

export async function initDatabase() {
  await pool.query('SELECT 1');
  console.log('Banco inicializado')
}