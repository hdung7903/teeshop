import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Facebook, Mail, MapPin, Phone } from "lucide-react"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Về Chúng Tôi - TEECRAFT",
  description: "TEECRAFT là cửa hàng thời trang trực tuyến với quần áo mặc hằng ngày cho nam nữ và dịch vụ in áo thun theo yêu cầu từ 1 chiếc.",
  keywords: "TEECRAFT, thời trang, quần áo, in áo thun, in áo theo yêu cầu, cửa hàng quần áo Việt Nam",
}

const contacts = [
  { icon: Phone, label: "Điện thoại", value: "0332 210 528", href: "tel:+84332210528" },
  { icon: Mail, label: "Email", value: "teecraft942025@gmail.com", href: "mailto:teecraft942025@gmail.com" },
  { icon: MapPin, label: "Địa chỉ", value: "Đê La Thành, Đống Đa, Hà Nội" },
]

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-5xl space-y-16 px-4 py-14">
      <section className="space-y-4">
        <h1 className="text-4xl font-bold text-balance font-[family-name:var(--font-playfair)]">Về TEECRAFT</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          TEECRAFT bán quần áo mặc hằng ngày cho nam và nữ, đồng thời nhận in áo thun theo hình của bạn, đặt từ 1 chiếc.
        </p>
        <div className="grid gap-4 pt-4 md:grid-cols-2">
          <div className="relative aspect-[3/2]">
            <Image src="/about_1.png" alt="Áo thun in theo yêu cầu của TEECRAFT" fill sizes="(max-width: 768px) 100vw, 50vw" className="rounded-xl object-cover object-bottom" />
          </div>
          <div className="relative aspect-[3/2]">
            <Image src="/products/hoodie-xam.jpg" alt="Áo hoodie nỉ bông của TEECRAFT" fill sizes="(max-width: 768px) 100vw, 50vw" className="rounded-xl object-cover" />
          </div>
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Quần áo mặc hằng ngày</h2>
          <p className="text-muted-foreground">
            Áo thun, sơ mi, quần jeans, áo khoác, đầm và phụ kiện. Mỗi sản phẩm ghi rõ chất liệu, kích thước và số lượng còn trong kho theo từng màu và size.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">In áo theo yêu cầu</h2>
          <p className="text-muted-foreground">
            Tải hình lên, đặt vào mặt trước hoặc mặt sau áo, xem trước ngay trên màn hình rồi đặt in. Có sẵn kho hình mẫu nếu bạn chưa có ý tưởng.
          </p>
          <Button asChild variant="link" className="h-auto p-0">
            <Link href="/design">Thử công cụ thiết kế</Link>
          </Button>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-bold font-[family-name:var(--font-playfair)]">Liên hệ</h2>
        <ul className="grid gap-6 md:grid-cols-3">
          {contacts.map(({ icon: Icon, label, value, href }) => (
            <li key={label} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{label}</p>
                {href ? <a href={href} className="break-all font-medium hover:underline">{value}</a> : <p className="font-medium">{value}</p>}
              </div>
            </li>
          ))}
        </ul>
        <Button asChild variant="outline">
          <a href="https://www.facebook.com/profile.php?id=61581261208179" target="_blank" rel="noopener noreferrer">
            <Facebook className="h-4 w-4" /> Facebook
          </a>
        </Button>
      </section>
    </div>
  )
}
