import { asc } from "drizzle-orm"
import { z } from "zod"
import { imageUrl } from "@/server/catalog"
import { route } from "@/server/http"
import { sampleImages } from "@/server/schema"

export const GET = route("public", async ({ db }) =>
  (await db.select().from(sampleImages).orderBy(asc(sampleImages.createdAt))).map((s) => ({ sampleImageId: s.id, imageUrl: s.imageUrl })))

export const POST = route("admin", async ({ db, body }) => {
  const [row] = await db.insert(sampleImages).values(await body(z.object({ imageUrl }))).returning({ id: sampleImages.id })
  return row.id
})
