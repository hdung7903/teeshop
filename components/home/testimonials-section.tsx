"use client"

import { useEffect, useState } from "react"
import { Star } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { getLatestReviews } from "@/services/feedbackServices"
import type { PublicReview } from "@/types/feedback"

/** Đánh giá thật, lấy từ các đơn khách đã nhận hàng. */
export function TestimonialsSection() {
  const [reviews, setReviews] = useState<PublicReview[]>([])

  useEffect(() => {
    getLatestReviews().then((res) => setReviews(res.data ?? []))
  }, [])

  if (reviews.length === 0) return null

  return (
    <section className="py-20 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold text-balance tracking-wide antialiased font-[family-name:var(--font-playfair)]">
            Khách hàng <span className="text-primary">nói gì</span>
          </h2>
          <p className="text-xl text-muted-foreground text-pretty max-w-3xl mx-auto">
            Đánh giá từ những khách đã mua và nhận hàng tại TEECRAFT.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {reviews.map((review) => (
            <Card key={review.id} className="border-border hover:shadow-lg transition-shadow duration-300">
              <CardHeader className="space-y-4">
                <div className="flex items-center space-x-1" aria-label={`${review.rating} trên 5 sao`}>
                  {Array.from({ length: review.rating }, (_, i) => (
                    <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <CardDescription className="text-foreground text-base leading-relaxed">“{review.feedback}”</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex items-center space-x-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                  {review.name.trim().split(/\s+/).at(-1)?.[0]}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-foreground">{review.name}</div>
                  <div className="truncate text-sm text-muted-foreground">{review.productName}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
