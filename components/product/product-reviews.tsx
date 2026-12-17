"use client"

import { useEffect, useState } from "react"
import { Star } from "lucide-react"
import { getProductFeedbacks } from "@/services/feedbackServices"
import type { FeedbackItem } from "@/types/feedback"

export function ProductReviews({ productId }: { productId: string }) {
  const [data, setData] = useState<{ reviews: FeedbackItem[]; average: number } | null>(null)

  useEffect(() => {
    let active = true
    getProductFeedbacks(productId).then((res) => {
      if (active) setData({ reviews: res.data?.feedbacks ?? [], average: res.data?.averageRating ?? 0 })
    })
    return () => { active = false }
  }, [productId])

  return (
    <section>
      <h2 className="mb-1 text-2xl font-bold font-[family-name:var(--font-playfair)]">Đánh giá</h2>
      {!data ? (
        <p className="text-muted-foreground">Đang tải đánh giá...</p>
      ) : data.reviews.length === 0 ? (
        <p className="text-muted-foreground">Chưa có đánh giá nào. Bạn có thể đánh giá sau khi nhận hàng.</p>
      ) : (
        <>
          <p className="text-muted-foreground">{data.average.toFixed(1).replace(".", ",")}/5 từ {data.reviews.length} đánh giá</p>
          <ul className="divide-y">
            {data.reviews.map((review) => (
              <li key={review.id} className="space-y-1 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-medium">{review.createdBy?.name || review.userName || "Khách hàng"}</span>
                  <span className="flex" role="img" aria-label={`${review.rating} trên 5 sao`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/40"}`} />
                    ))}
                  </span>
                  <span className="text-sm text-muted-foreground">{new Date(review.createdAt).toLocaleDateString("vi-VN")}</span>
                </div>
                <p className="break-words text-muted-foreground">{review.feedback}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
