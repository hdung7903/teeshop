"use client"

import { usePathname } from "next/navigation"
import ScrollUp from "@/components/custom/scrollUp"

export default function GlobalFloaters() {
  const pathname = usePathname()
  if (pathname.startsWith("/auth") || pathname === "/design") return null
  return <ScrollUp />
}
