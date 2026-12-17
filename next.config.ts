import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chỉ Docker mới cần bản standalone, `next start` và Vercel thì không.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // PGlite tự đọc file .wasm cạnh nó nên không được gộp vào bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Các file SQL được đọc lúc chạy (API và các trang render ở server), Next không tự nhận ra.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  redirects: async () => [
    { source: "/admin", destination: "/admin/dashboard", permanent: false },
    { source: "/admin/templates", destination: "/admin/products", permanent: false },
  ],
};

export default nextConfig;
