import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { createClient } from '@libsql/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

/**
 * Creates the Prisma client.
 *
 * - Production (Vercel / serverless): uses Turso (libSQL) via the driver
 *   adapter. A hosted DB is REQUIRED on Vercel because the serverless
 *   filesystem is read-only and SQLite file writes would fail.
 *   Configure with env vars:
 *     DATABASE_URL          = libsql://<your-db>.turso.io
 *     DATABASE_AUTH_TOKEN   = <turso auth token>
 *
 * - Local dev: keeps using the file-based SQLite DB (DATABASE_URL=file:...)
 *   so your existing local data and workflow are untouched.
 */
function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL || ''
  const isProduction = process.env.NODE_ENV === 'production'

  if (url.startsWith('libsql://') || url.startsWith('libsql:')) {
    const authToken = process.env.DATABASE_AUTH_TOKEN
    const libsql = createClient({ url, authToken })
    const adapter = new PrismaLibSql(libsql)
    return new PrismaClient({
      adapter,
      log: isProduction ? ['error'] : ['query', 'error'],
    })
  }

  return new PrismaClient({
    log: isProduction ? ['error'] : ['query', 'error'],
  })
}

export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
