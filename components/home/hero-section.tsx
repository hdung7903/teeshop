import Link from "next/link"
import { Button } from "@/components/ui/button"

export function HeroSection() {
  return (
    <section className="border-b">
      <div className="container mx-auto grid items-center gap-10 px-4 py-14 lg:grid-cols-2 lg:py-24">
        <div className="space-y-6">
          <h1 className="text-4xl font-bold leading-tight text-balance lg:text-5xl font-[family-name:var(--font-playfair)]">
            Quần áo mặc hằng ngày, và áo in theo hình của bạn
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Áo thun, sơ mi, quần jeans, đầm và phụ kiện cho nam nữ. Muốn một chiếc áo riêng? Tải hình lên, xem trước rồi đặt in từ 1 chiếc.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/products">Xem sản phẩm</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/design">In áo theo yêu cầu</Link>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Thanh toán khi nhận hàng hoặc chuyển khoản · Đổi trả trong 5 ngày</p>
        </div>

        <img src="/landing.png" alt="Bộ sưu tập của TEECRAFT" className="aspect-square w-full rounded-xl object-cover" />
      </div>
    </section>
  )
}
