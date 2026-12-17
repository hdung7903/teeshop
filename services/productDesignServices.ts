import { api } from "@/lib/api"
import type {
  CreateOrUpdateProductDesignResponse, CreateProductDesignRequest, DeleteProductDesignByIdResponse, GetProductDesignByIdResponse,
  SearchProductDesignsResponse,
} from "@/types/productDesign"

export const createProductDesign = (body: CreateProductDesignRequest): Promise<CreateOrUpdateProductDesignResponse> =>
  api("designs", { method: "POST", body })
export const searchProductDesigns = (query: { PageNumber: number; PageSize: number; SearchTerm?: string }): Promise<SearchProductDesignsResponse> =>
  api("designs", { query })
export const getProductDesignById = (id: string): Promise<GetProductDesignByIdResponse> => api(`designs/${id}`)
export const deleteProductDesignById = (id: string): Promise<DeleteProductDesignByIdResponse> => api(`designs/${id}`, { method: "DELETE" })
