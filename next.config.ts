import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chỉ Docker mới cần bản standalone, `next start` và Vercel thì không.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  // PGlite tự đọc file .wasm cạnh nó nên không được gộp vào bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Các file SQL được đọc lúc chạy, Next không tự nhận ra.
  outputFileTracingIncludes: { "/api/**": ["./drizzle/**/*"] },
};

export default nextConfig;
