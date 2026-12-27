import { drizzle } from 'drizzle-orm/node-postgres'
import { sql, type SQL } from 'drizzle-orm'
import { readFileSync } from 'node:fs'
import pg from 'pg'

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgres://booking:booking@127.0.0.1:55432/booking',
})

export const db = drizzle(pool)

export const migrate = () =>
  pool.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))

export type Connection = Pick<typeof db, 'execute'>

export async function rows<T>(connection: Connection, query: SQL) {
  return (await connection.execute(query)).rows as T[]
}

export async function one<T>(connection: Connection, query: SQL) {
  return (await rows<T>(connection, query))[0] as T | undefined
}

export { sql }
