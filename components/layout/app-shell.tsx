"use client"

import { usePathname } from "next/navigation"
import { Header } from "@/components/home/header"
import { Footer } from "@/components/home/footer"
import type { ReactNode } from "react"

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const hideChrome = pathname?.startsWith("/design") || pathname?.startsWith("/auth") || pathname?.startsWith("/admin")

  // For auth and design pages, render children without chrome
  if (hideChrome) {
    return <>{children}</>
  }

  // For regular pages, render with header and footer
  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">{children}</main>
      <Footer />
    </>
  )
}


