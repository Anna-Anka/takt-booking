import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'

const pg = new EmbeddedPostgres({
  user: 'booking',
  password: 'booking',
  databaseDir: './.pg',
  port: 55432,
  persistent: true,
  postgresFlags: ['-h', '127.0.0.1'],
})

const fresh = !existsSync('.pg/PG_VERSION')

if (fresh) {
  await pg.initialise()
}

await pg.start()

if (fresh) {
  await pg.createDatabase('booking')
  await pg.createDatabase('booking_test')
}

console.log('PostgreSQL ready')
process.on('SIGINT', () => pg.stop())
