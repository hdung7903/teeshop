import type { Metadata } from "next"
import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { ContactForm } from "@/components/contact-form"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Liên Hệ - TEECRAFT",
  description: "Liên hệ TEECRAFT để được hỗ trợ về đơn hàng, size, đổi trả và in áo theo yêu cầu.",
  keywords: "TEECRAFT, liên hệ, hỗ trợ khách hàng, đơn hàng, đổi trả, in áo theo yêu cầu",
}

const info = [
  { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
  { icon: Phone, label: "Điện thoại", value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` },
  { icon: MapPin, label: "Địa chỉ", value: site.address },
  { icon: Clock, label: "Giờ làm việc", value: site.hours },
].filter((item) => item.value)

const faqs = [
  { q: "Bao lâu thì tôi nhận được hàng?", a: "Hàng có sẵn giao trong 2-4 ngày. Áo in theo yêu cầu cần thêm 1-2 ngày để in." },
  { q: "Tôi có thể in hình của mình lên áo không?", a: "Có. Bạn tải ảnh JPG, PNG, GIF hoặc WebP (tối đa 4MB) lên trang in áo, nên dùng PNG nền trong để hình in đẹp nhất." },
  { q: "Tôi có thể huỷ đơn hàng không?", a: "Có, bạn tự huỷ được trong mục Đơn hàng khi đơn còn ở trạng thái chờ xác nhận." },
]

export default function ContactPage() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-14">
      <h1 className="mb-2 text-4xl font-bold font-[family-name:var(--font-playfair)]">Liên hệ</h1>
      <p className="mb-10 text-lg text-muted-foreground">Hỏi về đơn hàng, size, đổi trả hoặc in áo.</p>

      <div className="grid gap-12 lg:grid-cols-2">
        <section>
          <h2 className="mb-1 text-xl font-semibold">Gửi tin nhắn</h2>
          <p className="mb-5 text-sm text-muted-foreground">Bấm gửi sẽ mở ứng dụng email của bạn với nội dung soạn sẵn.</p>
          <ContactForm email={site.email} />
        </section>

        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-xl font-semibold">Thông tin</h2>
            <ul className="space-y-4">
              {info.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    {href ? <a href={href} className="break-all font-medium hover:underline">{value}</a> : <p className="font-medium">{value}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Câu hỏi thường gặp</h2>
            <dl className="space-y-4">
              {faqs.map(({ q, a }) => (
                <div key={q}>
                  <dt className="font-medium">{q}</dt>
                  <dd className="text-muted-foreground">{a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
