import { Pool } from "pg";

export const pool = new Pool({
  user: "admin",
  password: "password123",
  host: "localhost",
  port: 5432,
  database: "sctec",
  max: 10,
  min: 2
});

export async function initDatabase() {
  await pool.query('SELECT 1');
  console.log('Banco inicializado')
}