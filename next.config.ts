import type { NextConfig } from "next";

const config: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    // The hero picture carries ?v=<hash>, so replacing the file shows at once.
    localPatterns: [{ pathname: "/images/**" }],
  },
  // Model, clip and hero addresses change with their content (?v=<hash>), so a copy can be kept for good.
  headers: async () =>
    ["/models/:path*", "/videos/:path*", "/images/teardown/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    })),
  poweredByHeader: false,
};

export default config;
