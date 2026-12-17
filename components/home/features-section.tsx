import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Palette, ShoppingBag, Users, Shirt, Heart } from "lucide-react"

const features = [
  {
    icon: Shirt,
    title: "Bộ Sưu Tập Được Tuyển Chọn",
    description:
      "Các món đồ theo mùa và những món thiết yếu hàng ngày được thiết kế cho tủ quần áo hiện đại.",
  },
  {
    icon: Palette,
    title: "Vải Cao Cấp",
    description:
      "Chất liệu mềm mại, thoáng khí với chất lượng bền lâu và chú ý đến từng chi tiết.",
  },
  {
    icon: ShoppingBag,
    title: "Thanh Toán Nhanh, An Toàn",
    description: "Thanh toán khi nhận hàng (COD) hoặc quét mã QR chuyển khoản.",
  },
  {
    icon: Users,
    title: "Kích Thước Rõ Ràng",
    description:
      "Đủ size, hiển thị số lượng còn trong kho theo từng màu và kích thước.",
  },
  {
    icon: Heart,
    title: "Được Khách Hàng Yêu Thích",
    description: "Đánh giá công khai từ những khách đã nhận hàng, xem ngay trên từng sản phẩm.",
  },
  {
    icon: ShoppingBag,
    title: "Đổi Trả Dễ Dàng",
    description: "Đổi trả miễn phí trong 5 ngày kể từ khi nhận hàng.",
  },
  {
    icon: Palette,
    title: "In Áo Theo Yêu Cầu",
    description: "Tải hình của bạn lên, xem trước trên áo và đặt in từ 1 chiếc.",
  },
  {
    icon: Users,
    title: "Hỗ Trợ Chuyên Nghiệp",
    description: "Chăm sóc khách hàng thân thiện sẵn sàng giúp đỡ với đơn hàng và kích thước.",
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold text-balance tracking-wide antialiased font-[family-name:var(--font-playfair)]">
            {"Thiết Kế Cho "}
            <span className="text-primary">{"Phong Cách Hàng Ngày"}</span>
          </h2>
          <p className="text-xl text-muted-foreground text-pretty max-w-3xl mx-auto">
            {"Mua sắm những món đồ chất lượng với chi tiết tinh tế, vừa vặn dễ dàng và giao hàng không căng thẳng."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="border-border hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="space-y-4">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
