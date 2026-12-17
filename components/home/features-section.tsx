import { Palette, RotateCcw, Ruler, Wallet } from "lucide-react"

const features = [
  { icon: Ruler, title: "Còn hàng rõ ràng", description: "Mỗi màu và size hiển thị đúng số lượng còn trong kho." },
  { icon: Wallet, title: "Hai cách thanh toán", description: "Trả tiền khi nhận hàng, hoặc chuyển khoản bằng mã QR." },
  { icon: RotateCcw, title: "Đổi trả trong 5 ngày", description: "Đổi trả miễn phí kể từ ngày nhận hàng." },
  { icon: Palette, title: "In áo từ 1 chiếc", description: "Tải hình lên, xem trước trên áo rồi đặt in, không cần đặt số lượng lớn." },
]

export function FeaturesSection() {
  return (
    <section className="border-b bg-muted/30 py-14">
      <div className="container mx-auto px-4">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title} className="space-y-2">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
