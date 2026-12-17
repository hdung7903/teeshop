import type { Metadata } from "next"
import { HeroSection } from "@/components/home/hero-section"
import { FeaturesSection } from "@/components/home/features-section"
import { HowItWorksSection } from "@/components/home/how-it-works-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { CTASection } from "@/components/home/cta-section"
import { VoucherDialog } from "@/components/home/voucher-dialog"
import { FeaturedProductsSection } from "@/components/home/featured-products-section"

export const metadata: Metadata = {
  title: "TEECRAFT - Thời trang hằng ngày & in áo theo yêu cầu",
  description: "Thời trang nam nữ mặc hằng ngày và dịch vụ in áo thun theo yêu cầu. Giao hàng toàn quốc, thanh toán khi nhận hàng hoặc chuyển khoản.",
  keywords: "TEECRAFT, quần áo, áo thun, áo sơ mi, quần jeans, đầm, in áo theo yêu cầu, thời trang Việt Nam",
  icons: [
    {
      rel: 'icon',
      type: 'image/png',
      url: '/branch.png?v=1',
    },
    {
      rel: 'shortcut icon',
      type: 'image/png',
      url: '/branch.png?v=1',
    },
    {
      rel: 'apple-touch-icon',
      type: 'image/png',
      url: '/branch.png?v=1',
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <VoucherDialog />
      <HeroSection />
      <FeaturesSection />
      <FeaturedProductsSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <CTASection />
    </>
  )
}
