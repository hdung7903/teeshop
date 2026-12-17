import { api, apiOrThrow, errorText } from "@/lib/api"
import { uploadImage } from "./storageService"

export interface SampleImage {
  sampleImageId: string
  imageUrl: string
}

export const getSampleImages = () => api<SampleImage[]>("sample-images")

export async function uploadSampleImage(file: File) {
  const uploaded = await uploadImage(file)
  if (!uploaded.success || !uploaded.data) throw new Error(errorText(uploaded, "Không tải được ảnh lên"))
  return apiOrThrow<string>("sample-images", { method: "POST", body: { imageUrl: uploaded.data } })
}

export const deleteSampleImage = (id: string) => apiOrThrow<boolean>(`sample-images/${id}`, { method: "DELETE" })
