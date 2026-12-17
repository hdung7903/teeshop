import { api } from "@/lib/api"
import type {
  CreateOrUpdateProductRequest, CreateOrUpdateProductResponse, DeleteProductByIdResponse, GetProductByIdResponse, SearchProductsResponse,
} from "@/types/product"

export interface SearchProductsQuery {
  SearchTerm?: string
  CategoryId?: string
  MinPrice?: number
  MaxPrice?: number
  SortBy: "NAME" | "PRICE" | "CREATED_ON"
  SortDescending: boolean
  PageNumber: number
  PageSize: number
}

export const searchProducts = (query: SearchProductsQuery): Promise<SearchProductsResponse> => api("products", { query })
export const getProductById = (id: string): Promise<GetProductByIdResponse> => api(`products/${id}`)
export const deleteProductById = (id: string): Promise<DeleteProductByIdResponse> => api(`products/${id}`, { method: "DELETE" })
export const createOrUpdateProduct = (body: CreateOrUpdateProductRequest): Promise<CreateOrUpdateProductResponse> =>
  api("products", { method: "POST", body })
