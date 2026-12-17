import Link from "next/link"
import { Button } from "@/components/ui/button"

export function CTASection() {
  return (
    <section className="pb-16">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:p-10">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold">Muốn một chiếc áo của riêng bạn?</h2>
            <p className="text-primary-foreground/80">Thiết kế ngay trên trình duyệt, in từ 1 chiếc.</p>
          </div>
          <Button variant="secondary" size="lg" asChild>
            <Link href="/design">Bắt đầu thiết kế</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
