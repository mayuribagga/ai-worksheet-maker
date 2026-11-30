import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Product covers from Teachers Pay Teachers (see src/lib/tpt.ts).
    remotePatterns: [{ protocol: "https", hostname: "ecdn.teacherspayteachers.com", pathname: "/thumbitem/**" }],
  },
  // Keep these unbundled (resvg is a native module).
  serverExternalPackages: ["@react-pdf/renderer", "pptxgenjs", "@resvg/resvg-js"],
  // Read from disk at runtime by the PDF and PowerPoint routes.
  outputFileTracingIncludes: {
    "/worksheets/[id]/pdf": ["./src/assets/fonts/*", "./public/brand/logo-horizontal.png", "./public/pictures/*"],
    "/worksheets/[id]/pptx": ["./src/assets/fonts/*.ttf", "./public/pictures/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
