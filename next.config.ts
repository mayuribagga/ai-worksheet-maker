import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Product covers from Teachers Pay Teachers (see src/lib/tpt.ts).
    remotePatterns: [{ protocol: "https", hostname: "ecdn.teacherspayteachers.com", pathname: "/thumbitem/**" }],
  },
  // The PDF, PowerPoint and image libraries run as plain Node.js code rather
  // than being bundled (the image renderer is a native module).
  serverExternalPackages: ["@react-pdf/renderer", "pptxgenjs", "@resvg/resvg-js"],
  // Files the PDF and PowerPoint downloads read from disk, so they're included when deployed.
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
