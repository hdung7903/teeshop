import { HeroSection } from "@/components/home/hero-section"
import { FeaturesSection } from "@/components/home/features-section"
import { HowItWorksSection } from "@/components/home/how-it-works-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { CTASection } from "@/components/home/cta-section"
import { VoucherDialog } from "@/components/home/voucher-dialog"
import { FeaturedProductsSection } from "@/components/home/featured-products-section"

export const dynamic = "force-dynamic" // hàng mới lấy thẳng từ database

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
