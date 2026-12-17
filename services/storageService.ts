import { api } from "@/lib/api"

/** Tải ảnh lên, trả về đường dẫn ảnh trong `data`. */
export function uploadImage(file: File) {
  const body = new FormData()
  body.append("file", file)
  return api<string>("files", { method: "POST", body })
}
