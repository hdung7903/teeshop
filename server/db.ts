import path from "node:path"
import { sql } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"
import * as schema from "./schema"

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

const globalForDb = globalThis as unknown as { teecraftDb?: Promise<Db> }

/** Có DATABASE_URL thì dùng Postgres thật, không thì dùng Postgres nhúng (PGlite) trong .data/. */
export function getDb(): Promise<Db> {
  if (!globalForDb.teecraftDb) {
    globalForDb.teecraftDb = connect().catch((error) => {
      globalForDb.teecraftDb = undefined
      throw error
    })
  }
  return globalForDb.teecraftDb
}

export const migrationsFolder = path.join(process.cwd(), "drizzle")

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL
  if (url) {
    const { default: postgres } = await import("postgres")
    const { drizzle } = await import("drizzle-orm/postgres-js")
    // prepare: false để chạy được sau connection pooler (Neon, Supabase, PgBouncer)
    const remote = drizzle(postgres(url, { prepare: false, max: 5, onnotice: () => {} }), { schema })
    if (process.env.AUTO_MIGRATE === "true") {
      const { migrate } = await import("drizzle-orm/postgres-js/migrator")
      await migrate(remote, { migrationsFolder })
      await seedIfEmpty(remote as unknown as Db)
    }
    return remote as unknown as Db
  }

  const { mkdir } = await import("node:fs/promises")
  const { PGlite } = await import("@electric-sql/pglite")
  const { drizzle } = await import("drizzle-orm/pglite")
  const { migrate } = await import("drizzle-orm/pglite/migrator")
  const dataDir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite")
  await mkdir(dataDir, { recursive: true })
  const local = drizzle(new PGlite(dataDir), { schema })
  await migrate(local, { migrationsFolder })
  const db = local as unknown as Db
  await seedIfEmpty(db)
  return db
}

async function seedIfEmpty(db: Db) {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users)
  if (count === 0) {
    const { seed } = await import("./seed")
    await seed(db)
  }
}
