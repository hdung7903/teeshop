import { api } from "@/lib/api"
import type { PagedResult } from "@/types/product"
import type {
  CreateOrUpdateTemplateRequest, CreateOrUpdateTemplateResponse, DeleteTemplateByIdResponse, GetTemplateByIdResponse,
  GetTemplatesByProductResponse, TemplateSummaryItem,
} from "@/types/template"

export const createOrUpdateTemplate = (body: CreateOrUpdateTemplateRequest): Promise<CreateOrUpdateTemplateResponse> =>
  api("templates", { method: "POST", body })
export const getTemplateById = (id: string): Promise<GetTemplateByIdResponse> => api(`templates/${id}`)
export const deleteTemplateById = (id: string): Promise<DeleteTemplateByIdResponse> => api(`templates/${id}`, { method: "DELETE" })

export const searchTemplates = (query: { ProductId?: string; PageNumber: number; PageSize: number }) =>
  api<PagedResult<TemplateSummaryItem>>("templates", { query })

export async function getTemplatesByProduct(productId: string, productOptionValueId?: string): Promise<GetTemplatesByProductResponse> {
  const res = await api<PagedResult<TemplateSummaryItem>>("templates", {
    query: { ProductId: productId, ProductOptionValueId: productOptionValueId, PageNumber: 1, PageSize: 100 },
  })
  return { ...res, data: res.data?.items }
}
