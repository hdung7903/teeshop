import { api } from "@/lib/api"
import type {
  CreateOrUpdateCategoryRequest, CreateOrUpdateCategoryResponse, DeleteCategoryByIdResponse, GetAllCategoriesResponse, GetCategoryByIdResponse,
} from "@/types/category"

export const getAll = (): Promise<GetAllCategoriesResponse> => api("categories")
export const getById = (id: string): Promise<GetCategoryByIdResponse> => api(`categories/${id}`)
export const deleteById = (id: string): Promise<DeleteCategoryByIdResponse> => api(`categories/${id}`, { method: "DELETE" })
export const createOrUpdate = ({ id, ...body }: CreateOrUpdateCategoryRequest): Promise<CreateOrUpdateCategoryResponse> =>
  id ? api(`categories/${id}`, { method: "PUT", body }) : api("categories", { method: "POST", body })
