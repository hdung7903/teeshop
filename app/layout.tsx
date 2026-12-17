import type React from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Roboto_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});
const robotoMono = Roboto_Mono({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-roboto-mono",
  display: "swap",
});
const playfairDisplay = Playfair_Display({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-playfair",
  display: "swap",
});
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { ReduxProvider } from "@/components/providers/redux-provider";
import { baseUrl } from "@/lib/site";
import { NavigationLoading } from "@/components/ui/navigation-loading";
import GlobalFloaters from "@/components/custom/global-floaters";
import { ClientOnly } from "@/components/ui/client-only";

const title = "TEECRAFT - Thời trang hằng ngày và in áo theo yêu cầu";
const description =
  "Quần áo nam nữ mặc hằng ngày và in áo thun theo hình của bạn. Giao hàng toàn quốc, thanh toán khi nhận hàng hoặc chuyển khoản.";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: { default: title, template: "%s - TEECRAFT" },
  description,
  icons: { icon: "/branch.png", apple: "/branch.png" },
  openGraph: { title, description, images: ["/landing.png"], type: "website", locale: "vi_VN", siteName: "TEECRAFT" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning={true}>
      <body
        className={`font-sans ${inter.variable} ${jetbrainsMono.variable} ${robotoMono.variable} ${playfairDisplay.variable}`}
        suppressHydrationWarning={true}
      >
        <ReduxProvider>
          <ClientOnly>
            <Toaster />
          </ClientOnly>
          <AppShell>
            {children}
          </AppShell>
          <ClientOnly>
            <GlobalFloaters />
            <NavigationLoading />
          </ClientOnly>
        </ReduxProvider>
      </body>
    </html>
  );
}
