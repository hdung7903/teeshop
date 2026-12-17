import { api } from "@/lib/api"
import type { CreateFeedbackRequest, GetProductFeedbacksResponse, PublicReview } from "@/types/feedback"

export const createFeedback = (body: CreateFeedbackRequest) => api<{ id: string }>("reviews", { method: "POST", body })
export const getProductFeedbacks = (productId: string) => api<GetProductFeedbacksResponse>(`products/${productId}/reviews`)
export const getLatestReviews = () => api<PublicReview[]>("reviews")
