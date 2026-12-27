import EmbeddedPostgres from 'embedded-postgres'
import { existsSync, realpathSync } from 'node:fs'
import { Client } from 'pg'

const databaseDir = './.pg'
const connection = {
  host: '127.0.0.1',
  port: 55432,
  user: 'booking',
  password: 'booking',
}

async function runningHere() {
  const client = new Client({ ...connection, database: 'postgres', connectionTimeoutMillis: 2500 })

  try {
    await client.connect()
  } catch (error) {
    await client.end()

    if ((error as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
      return false
    }

    throw new Error('Порт 55432 занят, но проверить PostgreSQL не удалось.', { cause: error })
  }

  try {
    const { rows } = await client.query('SHOW data_directory')

    if (
      !existsSync(databaseDir) ||
      realpathSync(rows[0].data_directory) !== realpathSync(databaseDir)
    ) {
      throw new Error(
        'На порту 55432 работает PostgreSQL из другой папки. Проверьте запущенные проекты.',
      )
    }

    return true
  } finally {
    await client.end()
  }
}

async function ensureDatabases() {
  const client = new Client({ ...connection, database: 'postgres' })
  await client.connect()

  try {
    for (const name of ['booking', 'booking_test']) {
      const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])

      if (!result.rowCount) {
        await client.query('CREATE DATABASE ' + client.escapeIdentifier(name))
      }
    }
  } finally {
    await client.end()
  }
}

async function start() {
  const running = await runningHere()

  if (!running) {
    const postgres = new EmbeddedPostgres({
      ...connection,
      databaseDir,
      persistent: true,
      postgresFlags: ['-h', connection.host],
    })

    if (!existsSync(databaseDir + '/PG_VERSION')) {
      await postgres.initialise()
    }

    await postgres.start()
    process.once('SIGINT', () => postgres.stop())
  }

  await ensureDatabases()

  console.log(
    running ? 'PostgreSQL ready · база проекта уже запущена на порту 55432' : 'PostgreSQL ready',
  )
}

await start()
