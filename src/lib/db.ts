import mysql from 'mysql2'
import { drizzle } from 'drizzle-orm/mysql2'

const createDatabase = (prefix: 'GAMES' | 'BERRYDASH' | 'GEOMETRYRAYS') =>
  drizzle(
    mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env[`${prefix}_DB_USER`] ?? '',
      password: process.env[`${prefix}_DB_PASS`] ?? '',
      database: process.env[`${prefix}_DB_NAME`] ?? ''
    })
  )

export const gamesDb = createDatabase('GAMES')
export const berryDashDb = createDatabase('BERRYDASH')
export const geometryRaysDb = createDatabase('GEOMETRYRAYS')
