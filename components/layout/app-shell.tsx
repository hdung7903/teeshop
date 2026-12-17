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
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-background">{children}</main>
      <Footer />
    </div>
  )
}


