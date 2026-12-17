const steps = [
  { title: "Chọn sản phẩm", description: "Chọn màu và size, đọc đánh giá của khách đã mua." },
  { title: "Đặt hàng", description: "Điền địa chỉ, nhập mã giảm giá nếu có, chọn cách thanh toán." },
  { title: "Nhận hàng", description: "Theo dõi đơn trong tài khoản. Sau khi nhận hàng bạn có thể đánh giá sản phẩm." },
]

export function HowItWorksSection() {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="mb-10 text-3xl font-bold font-[family-name:var(--font-playfair)]">Cách đặt hàng</h2>
        <ol className="grid gap-8 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="space-y-2">
              <span className="text-sm font-medium text-muted-foreground">Bước {i + 1}</span>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
