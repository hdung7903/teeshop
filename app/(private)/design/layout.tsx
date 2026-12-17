import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = { title: "In áo theo yêu cầu" }

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
