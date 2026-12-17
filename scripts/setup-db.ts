/** Tạo bảng và nạp dữ liệu mẫu (nếu trống) cho Postgres trong DATABASE_URL. */
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"
import type { Db } from "../server/db"
import * as schema from "../server/schema"
import { seed } from "../server/seed"

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("Thiếu DATABASE_URL. Không có biến này thì app tự dùng PGlite và không cần chạy lệnh này.")
  const client = postgres(url, { max: 1 })
  const db = drizzle(client, { schema })
  await migrate(db, { migrationsFolder: "drizzle" })
  const existing = await db.select({ id: schema.users.id }).from(schema.users).limit(1)
  if (existing.length) console.warn("Database đã có dữ liệu, bỏ qua bước nạp mẫu.")
  else await seed(db as unknown as Db)
  await client.end()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
