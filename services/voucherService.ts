import { api } from "@/lib/api"
import type {
  CreateOrUpdateVoucherRequest, CreateOrUpdateVoucherResponse, DeleteVoucherByIdResponse, GetVoucherByIdResponse, SearchVouchersQuery,
  SearchVouchersResponse,
} from "@/types/voucher"

export const searchVouchers = (query: SearchVouchersQuery): Promise<SearchVouchersResponse> => api("vouchers", { query })
export const getVoucherById = (id: string): Promise<GetVoucherByIdResponse> => api(`vouchers/${id}`)
export const deleteVoucherById = (id: string): Promise<DeleteVoucherByIdResponse> => api(`vouchers/${id}`, { method: "DELETE" })
export const createOrUpdateVoucher = (body: CreateOrUpdateVoucherRequest): Promise<CreateOrUpdateVoucherResponse> =>
  api("vouchers", { method: "POST", body })
