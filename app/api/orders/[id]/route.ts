import { route } from "@/server/http"
import { getOrder } from "@/server/orders"

export const GET = route("user", ({ db, user, params }) => getOrder(db, params.id, user.id))
