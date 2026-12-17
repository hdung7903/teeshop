import { badRequest, notFound, route } from "@/server/http"
import { changeStatus, getOrder, markPaid, simulatedPayment } from "@/server/orders"

export const POST = route("user", async ({ db, user, params }) => {
  const order = await getOrder(db, params.id, user.id)
  switch (params.action) {
    case "cancel":
      await changeStatus(db, order.orderId, "CANCELLED", { userId: user.id })
      break
    case "confirm":
      if (order.status !== "SHIPPED") throw badRequest("Đơn hàng chưa được giao")
      await changeStatus(db, order.orderId, "CONFIRM_RECEIVED", { userId: user.id })
      break
    case "simulate-payment":
      if (!simulatedPayment()) throw notFound("Không tìm thấy API")
      if (!(await markPaid(db, order.orderId))) throw badRequest("Đơn hàng không ở trạng thái chờ thanh toán")
      break
    default:
      throw notFound("Không tìm thấy API")
  }
  return getOrder(db, params.id, user.id)
})
